import { prisma } from "@/lib/db";

const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD plus N calendar days (UTC noon anchor avoids DST edge cases). */
export function addDaysToDateString(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T12:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** True when the preferred local slot is in the past (date+time compared as wall-clock strings vs UTC now fallback). */
export function isCallSlotPast(preferredDate: string, preferredTime: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) return false;
  const [hh = "00", mm = "00"] = preferredTime.split(":");
  const slot = new Date(`${preferredDate}T${hh.padStart(2, "0")}${mm.padStart(2, "0")}:00`);
  if (Number.isNaN(slot.getTime())) {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return preferredDate < `${y}-${m}-${d}`;
  }
  return slot.getTime() < Date.now();
}

/**
 * Move overdue REQUESTED/CONFIRMED calls forward by 3 days until their slot is in the future.
 * Returns how many rows were updated.
 */
const RESCHEDULE_TTL_MS = 60_000;
let lastRescheduleAt = 0;
let rescheduleInflight: Promise<number> | null = null;

export async function rescheduleOverdueCalls() {
  if (rescheduleInflight) return rescheduleInflight;
  if (Date.now() - lastRescheduleAt < RESCHEDULE_TTL_MS) return 0;
  rescheduleInflight = rescheduleOverdueCallsNow()
    .then((updated) => {
      lastRescheduleAt = Date.now();
      return updated;
    })
    .finally(() => {
      rescheduleInflight = null;
    });
  return rescheduleInflight;
}

async function rescheduleOverdueCallsNow() {
  const open = await prisma.$queryRaw<
    { id: string; preferredDate: string; preferredTime: string }[]
  >`
    SELECT "id", "preferredDate", "preferredTime"
    FROM "CallSchedule"
    WHERE "status" IN ('REQUESTED', 'CONFIRMED')
  `;

  let updated = 0;
  const now = new Date();
  for (const call of open) {
    if (!isCallSlotPast(call.preferredDate, call.preferredTime)) continue;
    let nextDate = call.preferredDate;
    // Bump in 3-day steps until the slot is no longer overdue (guards against long downtime).
    for (let i = 0; i < 40; i += 1) {
      nextDate = addDaysToDateString(nextDate, 3);
      if (!isCallSlotPast(nextDate, call.preferredTime)) break;
    }
    if (nextDate === call.preferredDate) continue;
    await prisma.$executeRaw`
      UPDATE "CallSchedule"
      SET "preferredDate" = ${nextDate}, "updatedAt" = ${now}
      WHERE "id" = ${call.id}
    `;
    updated += 1;
  }
  return updated;
}

export function cancelledCallStillVisible(updatedAt: Date | string) {
  const stamp = new Date(updatedAt).getTime();
  if (Number.isNaN(stamp)) return false;
  return Date.now() - stamp < DAY_MS;
}

/**
 * Attach guest-booked calls (userId null) to a registered account when the email matches.
 * Used after Google / email login or registration so collectors see prior reservations.
 */
export async function claimGuestCallsForUser(userId: string, email: string) {
  const normalized = email.trim().toLowerCase();
  if (!userId || !normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return 0;
  }
  const result = await prisma.$executeRaw`
    UPDATE "CallSchedule"
    SET "userId" = ${userId}, "updatedAt" = ${new Date()}
    WHERE "userId" IS NULL
      AND lower(trim("email")) = ${normalized}
  `;
  return typeof result === "number" ? result : Number(result) || 0;
}
