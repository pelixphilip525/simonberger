import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { sendMail } from "@/lib/email";
import { cleanText } from "@/lib/utils";
import { rescheduleOverdueCalls } from "@/lib/calls";
import { finishAdminMutation, runAdminMutation } from "@/lib/admin-notice";
import {
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  Tabs,
  btnPrimary,
  callChannelLabel,
  type Tone,
} from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Call schedules" };

/** Admin may set these — cancellation is collector-only. */
const ADMIN_STATUSES = ["REQUESTED", "CONFIRMED", "COMPLETED"] as const;
const VIEW_STATUSES = ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;
type AdminStatus = (typeof ADMIN_STATUSES)[number];
type ViewStatus = (typeof VIEW_STATUSES)[number];

const STATUS_LABEL: Record<ViewStatus, string> = {
  REQUESTED: "Requested",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const STATUS_TONE: Record<ViewStatus, Tone> = {
  REQUESTED: "attention",
  CONFIRMED: "teal",
  COMPLETED: "success",
  CANCELLED: "muted",
};

type CallRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  preferredDate: string;
  preferredTime: string;
  timezone: string;
  channel: string;
  notes: string;
  status: string;
  meetingLink: string | null;
  productTitle: string | null;
  createdAt: Date;
};

function isAdminStatus(value: string): value is AdminStatus {
  return (ADMIN_STATUSES as readonly string[]).includes(value);
}

function isViewStatus(value: string): value is ViewStatus {
  return (VIEW_STATUSES as readonly string[]).includes(value);
}

function splitNotes(notes: string) {
  const match = notes.match(/^Duration: (.+?) \((\$\d+)\)/);
  if (!match) return { duration: null as string | null, body: notes.trim() };
  return {
    duration: `${match[1]} · ${match[2]}`,
    body: notes.replace(/^Duration:.*\n?/, "").trim(),
  };
}

function dateParts(date: string, time: string) {
  const d = new Date(`${date}T00:00:00Z`);
  return {
    weekday: d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }),
    day: d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "UTC" }),
    month: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
    time,
  };
}

async function updateCall(formData: FormData) {
  "use server";
  return runAdminMutation(async () => {
    await requireAdmin();
    const id = cleanText(String(formData.get("id") || ""), 80);
    const status = cleanText(String(formData.get("status") || "REQUESTED"), 20).toUpperCase();
    const preferredDate = cleanText(String(formData.get("preferredDate") || ""), 20);
    const preferredTime = cleanText(String(formData.get("preferredTime") || ""), 20);
    const rawLink = cleanText(String(formData.get("meetingLink") || ""), 300);
    const meetingLink = rawLink && /^https?:\/\//i.test(rawLink) ? rawLink : null;
    if (!id || !isAdminStatus(status)) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) || !preferredTime) {
      throw new Error("Enter a valid date and time for the call.");
    }

    const existing = await prisma.$queryRaw<
      {
        name: string;
        email: string;
        preferredDate: string;
        preferredTime: string;
        timezone: string;
        channel: string;
        status: string;
        productTitle: string | null;
      }[]
    >`
      SELECT c."name", c."email", c."preferredDate", c."preferredTime", c."timezone", c."channel", c."status",
             p."title" AS "productTitle"
      FROM "CallSchedule" c
      LEFT JOIN "Product" p ON p."id" = c."productId"
      WHERE c."id" = ${id}
      LIMIT 1
    `;
    const row = existing[0];
    if (!row) return;
    if (row.status === "CANCELLED") {
      throw new Error("Cancelled calls cannot be edited by the studio. Ask the collector to request a new slot.");
    }

    await prisma.$executeRaw`
      UPDATE "CallSchedule"
      SET "status" = ${status},
          "meetingLink" = ${meetingLink},
          "preferredDate" = ${preferredDate},
          "preferredTime" = ${preferredTime},
          "updatedAt" = ${new Date()}
      WHERE "id" = ${id}
    `;

    const scheduleChanged = row.preferredDate !== preferredDate || row.preferredTime !== preferredTime;
    const statusChanged = row.status !== status;

    if (statusChanged && status === "CONFIRMED") {
      await sendMail({
        to: row.email,
        subject: `Your private call is confirmed${row.productTitle ? ` — ${row.productTitle}` : ""}`,
        text: [
          `Hello ${row.name},`,
          "",
          `Your private studio consultation${row.productTitle ? ` regarding "${row.productTitle}"` : ""} has been confirmed.`,
          `Date & time: ${preferredDate} at ${preferredTime} (${row.timezone})`,
          `Channel: ${row.channel}`,
          meetingLink ? `Meeting link: ${meetingLink}` : null,
          "",
          "We look forward to speaking with you.",
        ]
          .filter(Boolean)
          .join("\n"),
      }).catch(() => undefined);
    } else if (scheduleChanged) {
      await sendMail({
        to: row.email,
        subject: `Your studio call was rescheduled${row.productTitle ? ` — ${row.productTitle}` : ""}`,
        text: [
          `Hello ${row.name},`,
          "",
          `Your private studio consultation${row.productTitle ? ` regarding "${row.productTitle}"` : ""} has been rescheduled.`,
          `Previous slot: ${row.preferredDate} at ${row.preferredTime} (${row.timezone})`,
          `New slot: ${preferredDate} at ${preferredTime} (${row.timezone})`,
          `Channel: ${row.channel}`,
          meetingLink ? `Meeting link: ${meetingLink}` : null,
          "",
          "If this time does not work, please contact the studio or cancel from your account and request a new slot.",
        ]
          .filter(Boolean)
          .join("\n"),
      }).catch(() => undefined);
    }

    await finishAdminMutation({
      notice: "call-updated",
      paths: ["/admin/calls", "/account", "/account/calls"],
      layout: true,
    });
  });
}

function zoneLabel(zone: string) {
  if (!zone || zone === "UTC") return "UTC";
  return zone.split("/").pop()?.replaceAll("_", " ") || zone;
}

export default async function AdminCallsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  await rescheduleOverdueCalls();

  const params = await searchParams;
  const requested = (params.status || "").toUpperCase();
  const activeFilter: ViewStatus | "ALL" = isViewStatus(requested) ? requested : "ALL";

  const allCalls = await prisma.$queryRaw<CallRow[]>`
    SELECT c."id", c."name", c."email", c."phone", c."preferredDate", c."preferredTime",
           c."timezone", c."channel", c."notes", c."status", c."meetingLink", c."createdAt",
           p."title" AS "productTitle"
    FROM "CallSchedule" c
    LEFT JOIN "Product" p ON p."id" = c."productId"
    ORDER BY c."preferredDate" ASC, c."preferredTime" ASC
    LIMIT 150
  `;

  const countFor = (status: ViewStatus) => allCalls.filter((call) => call.status === status).length;
  const calls = activeFilter === "ALL" ? allCalls : allCalls.filter((call) => call.status === activeFilter);

  const tabs = [
    { label: "All", href: "/admin/calls", count: allCalls.length, active: activeFilter === "ALL" },
    ...VIEW_STATUSES.map((status) => ({
      label: STATUS_LABEL[status],
      href: `/admin/calls?status=${status}`,
      count: countFor(status),
      active: activeFilter === status,
    })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Client correspondence"
        title="Call schedules"
        description="Confirm calls, update meeting links, and reschedule slots. Collectors cancel from their account — the studio cannot cancel a call."
      />

      <Tabs items={tabs} />

      {calls.length === 0 ? (
        <Panel>
          <EmptyState
            title="No calls in this view"
            text={activeFilter === "ALL" ? "Call requests will appear here." : "Try another status."}
          />
        </Panel>
      ) : (
        <ul className="space-y-3">
          {calls.map((call) => {
            const parts = dateParts(call.preferredDate, call.preferredTime);
            const notes = splitNotes(call.notes);
            const cancelled = call.status === "CANCELLED";
            const statusKey = isViewStatus(call.status) ? call.status : "CANCELLED";
            return (
              <li
                key={call.id}
                className="grid gap-5 border border-line bg-card p-5 md:grid-cols-[120px_minmax(0,1fr)]"
              >
                <div className="md:border-r md:border-line md:pr-5">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-stone">{parts.weekday}</p>
                  <p className="mt-1 font-serif text-3xl leading-none">
                    {parts.day}{" "}
                    <span className="text-lg text-stone">{parts.month}</span>
                  </p>
                  <p className="mt-3 text-sm font-medium tabular-nums">{parts.time}</p>
                  <p className="mt-1 break-words text-xs text-stone" title={call.timezone}>
                    {zoneLabel(call.timezone)}
                  </p>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-medium">{call.name}</p>
                      <p className="mt-0.5 text-sm text-stone">
                        <a href={`mailto:${call.email}`} className="hover:text-teal">
                          {call.email}
                        </a>
                        {" · "}
                        {call.phone}
                      </p>
                    </div>
                    <Pill tone={STATUS_TONE[statusKey]}>{STATUS_LABEL[statusKey]}</Pill>
                  </div>

                  <p className="mt-3 text-sm text-stone">
                    {callChannelLabel(call.channel)}
                    {notes.duration && (
                      <>
                        <span className="mx-1.5 text-line">·</span>
                        {notes.duration}
                      </>
                    )}
                    {call.productTitle && (
                      <>
                        <span className="mx-1.5 text-line">·</span>
                        <span className="text-teal">{call.productTitle}</span>
                      </>
                    )}
                  </p>

                  {notes.body && (
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{notes.body}</p>
                  )}

                  {cancelled ? (
                    <p className="mt-4 border-t border-line pt-4 text-sm text-stone">
                      Cancelled by the collector. Studio editing is closed for this request.
                    </p>
                  ) : (
                    <form
                      action={updateCall}
                      className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-[140px_minmax(0,1fr)_140px_minmax(0,1.2fr)_auto] sm:items-end"
                    >
                      <input type="hidden" name="id" value={call.id} />
                      <label>
                        <span className="label">Status</span>
                        <select
                          name="status"
                          defaultValue={isAdminStatus(call.status) ? call.status : "REQUESTED"}
                          className="field"
                        >
                          {ADMIN_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {STATUS_LABEL[status]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span className="label">Meeting link</span>
                        <input
                          name="meetingLink"
                          type="url"
                          defaultValue={call.meetingLink || ""}
                          placeholder="https://meet.google.com/..."
                          className="field"
                        />
                      </label>
                      <label>
                        <span className="label">Date</span>
                        <input
                          name="preferredDate"
                          type="date"
                          required
                          defaultValue={call.preferredDate}
                          className="field"
                        />
                      </label>
                      <label>
                        <span className="label">Time</span>
                        <input
                          name="preferredTime"
                          type="time"
                          required
                          defaultValue={call.preferredTime.slice(0, 5)}
                          className="field"
                        />
                      </label>
                      <button type="submit" className={btnPrimary}>
                        Save
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
