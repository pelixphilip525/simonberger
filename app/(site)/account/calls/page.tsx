import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AccountCallsList, type CollectorCall } from "@/components/account-calls-list";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scheduled Calls" };

export default async function AccountCallsPage() {
  const session = await requireUser();

  const calls = await prisma.$queryRaw<CollectorCall[]>`
    SELECT c."id", p."slug" AS "productSlug", p."title" AS "productTitle",
           c."preferredDate", c."preferredTime", c."timezone", c."channel",
           c."notes", c."status", c."meetingLink"
    FROM "CallSchedule" c
    LEFT JOIN "Product" p ON p."id" = c."productId"
    WHERE c."userId" = ${session.id}
    ORDER BY c."preferredDate" DESC, c."preferredTime" DESC
  `;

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
