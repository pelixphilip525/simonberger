import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { claimGuestCallsForUser, rescheduleOverdueCalls } from "@/lib/calls";
import { AccountCallsList, type CollectorCall } from "@/components/account-calls-list";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scheduled Calls" };

export default async function AccountCallsPage() {
  const session = await requireUser();
  await rescheduleOverdueCalls();
  // Backfill guest reservations made with this email before the account existed.
  await claimGuestCallsForUser(session.id, session.email).catch(() => undefined);
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const rows = await prisma.$queryRaw<
    {
      id: string;
      productSlug: string | null;
      productTitle: string | null;
      preferredDate: string;
      preferredTime: string;
      timezone: string;
      channel: string;
      notes: string;
      status: string;
      meetingLink: string | null;
      updatedAt: Date;
    }[]
  >`
    SELECT c."id", p."slug" AS "productSlug", p."title" AS "productTitle",
           c."preferredDate", c."preferredTime", c."timezone", c."channel",
           c."notes", c."status", c."meetingLink", c."updatedAt"
    FROM "CallSchedule" c
    LEFT JOIN "Product" p ON p."id" = c."productId"
    WHERE c."userId" = ${session.id}
      AND NOT (c."status" = 'CANCELLED' AND c."updatedAt" < ${cutoff})
    ORDER BY c."preferredDate" DESC, c."preferredTime" DESC
  `;

  const calls: CollectorCall[] = rows.map((row) => ({
    id: row.id,
    productSlug: row.productSlug,
    productTitle: row.productTitle,
    preferredDate: row.preferredDate,
    preferredTime: row.preferredTime,
    timezone: row.timezone,
    channel: row.channel,
    notes: row.notes,
    status: row.status,
    meetingLink: row.meetingLink,
    updatedAt: new Date(row.updatedAt).toISOString(),
  }));

  return (
    <div className="account-overview">
      <header className="account-header">
        <p className="account-header__kicker">
          <span>Private Consultations</span>
          <span className="account-header__rule" aria-hidden />
        </p>
        <h1 className="account-header__title">Scheduled Calls</h1>
        <p className="account-header__subtitle">
          Track your private studio consultations, download calendar invites, or join confirmed calls.
        </p>
      </header>

      <section className="account-card">
        <AccountCallsList initialCalls={calls} />
      </section>
    </div>
  );
}
