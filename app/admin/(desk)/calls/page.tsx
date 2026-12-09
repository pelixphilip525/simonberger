import Link from "next/link";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { sendMail } from "@/lib/email";
import { cleanText } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Call schedules" };

const STATUSES = ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;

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

async function updateCall(formData: FormData) {
  "use server";
  await requireAdmin();
  const id = cleanText(String(formData.get("id") || ""), 80);
  const status = cleanText(String(formData.get("status") || "REQUESTED"), 20).toUpperCase();
  const rawLink = cleanText(String(formData.get("meetingLink") || ""), 300);
  const meetingLink = rawLink && /^https?:\/\//i.test(rawLink) ? rawLink : null;
  if (!id || !STATUSES.includes(status as (typeof STATUSES)[number])) return;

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

  revalidatePath("/admin/calls");
  revalidatePath("/account");
  revalidatePath("/account/calls");
}

export default async function AdminCallsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const activeStatus = params.status?.toUpperCase() || "ALL";

  const allCalls = await prisma.$queryRaw<CallRow[]>`
    SELECT c."id", c."name", c."email", c."phone", c."preferredDate", c."preferredTime",
           c."timezone", c."channel", c."notes", c."status", c."meetingLink", c."createdAt",
           p."title" AS "productTitle"
    FROM "CallSchedule" c
    LEFT JOIN "Product" p ON p."id" = c."productId"
    ORDER BY c."createdAt" DESC
    LIMIT 150
  `;

  const counts: Record<string, number> = { ALL: allCalls.length };
  for (const s of STATUSES) counts[s] = 0;
  for (const call of allCalls) counts[call.status] = (counts[call.status] || 0) + 1;

  const calls =
    activeStatus === "ALL" ? allCalls : allCalls.filter((call) => call.status === activeStatus);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl">Call schedules</h1>
        <p className="mt-1 text-sm text-stone">
          Private consultation calls requested by collectors. Confirming or cancelling automatically notifies the collector by email.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["ALL", ...STATUSES] as const).map((status) => {
          const isCurrent = activeStatus === status;
          return (
            <Link
              key={status}
              href={status === "ALL" ? "/admin/calls" : `/admin/calls?status=${status}`}
              className={`rounded border px-3 py-1.5 text-xs font-medium uppercase tracking-wider transition ${
                isCurrent
                  ? "border-teal bg-teal text-white"
                  : "border-line bg-white text-ink hover:border-teal"
              }`}
            >
              {status} ({counts[status] || 0})
            </Link>
          );
        })}
      </div>

      {calls.length === 0 ? (
        <p className="border border-line bg-white px-5 py-8 text-sm text-stone">
          No call requests in this view.
        </p>
      ) : (
        <div className="space-y-4">
          {calls.map((call) => (
            <div key={call.id} className="border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-ink">
                    {call.name} <span className="font-normal text-stone">&lt;{call.email}&gt;</span>
                  </p>
                  <p className="mt-1 text-sm text-stone">
                    {call.phone} &middot; {call.preferredDate} at {call.preferredTime} ({call.timezone}) &middot; {call.channel}
                  </p>
                  {call.productTitle && (
                    <p className="mt-1 text-sm text-teal">Artwork: {call.productTitle}</p>
                  )}
                  {call.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{call.notes}</p>}
                </div>
                <span className="border border-line bg-sand px-2.5 py-1 text-xs uppercase tracking-wider text-ink">
                  {call.status}
                </span>
              </div>

              <form action={updateCall} className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
                <input type="hidden" name="id" value={call.id} />
                <label className="text-xs text-stone">
                  Status
                  <select name="status" defaultValue={call.status} className="field mt-1 min-w-[150px]">
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex-1 text-xs text-stone min-w-[220px]">
                  Meeting link (https://...)
                  <input
                    name="meetingLink"
                    type="url"
                    defaultValue={call.meetingLink || ""}
                    placeholder="https://meet.google.com/..."
                    className="field mt-1 w-full"
                  />
                </label>
                <button
                  type="submit"
                  className="min-h-[42px] rounded bg-teal px-4 text-sm font-medium text-white hover:bg-[#185349]"
                >
                  Save
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
