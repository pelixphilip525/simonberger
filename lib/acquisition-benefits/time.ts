const DEFAULT_TZ = "Europe/Zurich";

/** Calendar date YYYY-MM-DD in the given IANA timezone. */
export function localDateString(date: Date, timeZone = DEFAULT_TZ): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // fall through
  }
  return date.toISOString().slice(0, 10);
}

export function isWithinSchedule(
  now: Date,
  startAt: Date | null | undefined,
  endAt: Date | null | undefined,
): boolean {
  if (startAt && now < startAt) return false;
  if (endAt && now > endAt) return false;
  return true;
}

/** Effective status considering schedule windows (server clock). */
export function effectivePromotionStatus(
  status: string,
  now: Date,
  startAt: Date | null | undefined,
  endAt: Date | null | undefined,
): string {
  if (status === "DRAFT" || status === "PAUSED" || status === "ARCHIVED") return status;
  if (status === "EXPIRED") return "EXPIRED";
  if (endAt && now > endAt) return "EXPIRED";
  if (status === "SCHEDULED" || status === "ACTIVE") {
    if (startAt && now < startAt) return "SCHEDULED";
    if (isWithinSchedule(now, startAt, endAt)) return "ACTIVE";
    return "EXPIRED";
  }
  return status;
}

export function addCalendarDays(dateYmd: string, days: number): string {
  const [y, m, d] = dateYmd.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export { DEFAULT_TZ };
