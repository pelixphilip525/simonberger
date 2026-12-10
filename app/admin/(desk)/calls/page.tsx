import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { sendMail } from "@/lib/email";
import { cleanText } from "@/lib/utils";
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

const STATUSES = ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;
type Status = (typeof STATUSES)[number];

const STATUS_LABEL: Record<Status, string> = {
  REQUESTED: "Requested",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const STATUS_TONE: Record<Status, Tone> = {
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

function isStatus(value: string): value is Status {
  return (STATUSES as readonly string[]).includes(value);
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
    const rawLink = cleanText(String(formData.get("meetingLink") || ""), 300);
    const meetingLink = rawLink && /^https?:\/\//i.test(rawLink) ? rawLink : null;
    if (!id || !isStatus(status)) return;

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

    await prisma.$executeRaw`
      UPDATE "CallSchedule"
      SET "status" = ${status}, "meetingLink" = ${meetingLink}, "updatedAt" = ${new Date()}
      WHERE "id" = ${id}
    `;

    const row = existing[0];
    if (row && row.status !== status && (status === "CONFIRMED" || status === "CANCELLED")) {
      const subject =
        status === "CONFIRMED"
          ? `Your private call is confirmed${row.productTitle ? ` — ${row.productTitle}` : ""}`
          : `Update on your studio call request${row.productTitle ? ` — ${row.productTitle}` : ""}`;
      const body =
        status === "CONFIRMED"
          ? [
              `Hello ${row.name},`,
              "",
              `Your private studio consultation${row.productTitle ? ` regarding "${row.productTitle}"` : ""} has been confirmed.`,
              `Date & time: ${row.preferredDate} at ${row.preferredTime} (${row.timezone})`,
              `Channel: ${row.channel}`,
              meetingLink ? `Meeting link: ${meetingLink}` : null,
              "",
              "We look forward to speaking with you.",
            ]
              .filter(Boolean)
              .join("\n")
          : [
              `Hello ${row.name},`,
              "",
              `Your private studio call scheduled for ${row.preferredDate} at ${row.preferredTime} (${row.timezone}) has been cancelled.`,
              "If you would like to choose a new time, please request a new slot from the artwork page.",
            ].join("\n");

      await sendMail({ to: row.email, subject, text: body }).catch(() => undefined);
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
  const params = await searchParams;
  const requested = (params.status || "").toUpperCase();
  const activeFilter: Status | "ALL" = isStatus(requested) ? requested : "ALL";

  const allCalls = await prisma.$queryRaw<CallRow[]>`
    SELECT c."id", c."name", c."email", c."phone", c."preferredDate", c."preferredTime",
           c."timezone", c."channel", c."notes", c."status", c."meetingLink", c."createdAt",
           p."title" AS "productTitle"
    FROM "CallSchedule" c
    LEFT JOIN "Product" p ON p."id" = c."productId"
    ORDER BY c."preferredDate" ASC, c."preferredTime" ASC
    LIMIT 150
  `;

  const countFor = (status: Status) => allCalls.filter((call) => call.status === status).length;
  const calls = activeFilter === "ALL" ? allCalls : allCalls.filter((call) => call.status === activeFilter);

  const tabs = [
    { label: "All", href: "/admin/calls", count: allCalls.length, active: activeFilter === "ALL" },
    ...STATUSES.map((status) => ({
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
        description="Private consultation requests from collectors. Confirming or cancelling a call emails the collector automatically."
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
                    <Pill tone={STATUS_TONE[isStatus(call.status) ? call.status : "CANCELLED"]}>
                      {STATUS_LABEL[isStatus(call.status) ? call.status : "CANCELLED"]}
                    </Pill>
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

                  <form
                    action={updateCall}
                    className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[160px_minmax(0,1fr)_auto] sm:items-end"
                  >
                    <input type="hidden" name="id" value={call.id} />
                    <label>
                      <span className="label">Status</span>
                      <select name="status" defaultValue={call.status} className="field">
                        {STATUSES.map((status) => (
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
                    <button type="submit" className={btnPrimary}>
                      Save
                    </button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
