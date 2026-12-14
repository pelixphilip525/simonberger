import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatWhen, statusLabel } from "@/lib/utils";
import { claimGuestCallsForUser, rescheduleOverdueCalls } from "@/lib/calls";
import { Icon } from "@/components/icons";
import { AccountCallsList, type CollectorCall } from "@/components/account-calls-list";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account" };

export default async function AccountPage() {
  const session = await requireUser();
  await rescheduleOverdueCalls();
  await claimGuestCallsForUser(session.id, session.email).catch(() => undefined);

  const [commissions, commissionCount, wishlistCount, scheduledCallRows] = await Promise.all([
    prisma.commission.findMany({
      where: { userId: session.id, status: { not: "CANCELLED" } },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.commission.count({ where: { userId: session.id, status: { not: "CANCELLED" } } }),
    prisma.wishlistItem.count({ where: { userId: session.id } }),
    prisma.$queryRaw<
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
        AND NOT (c."status" = 'CANCELLED' AND c."updatedAt" < ${new Date(Date.now() - 24 * 60 * 60 * 1000)})
      ORDER BY c."preferredDate" ASC, c."preferredTime" ASC
      LIMIT 5
    `,
  ]);

  const scheduledCalls: CollectorCall[] = scheduledCallRows.map((row) => ({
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

  const firstName = session.name.trim().split(/\s+/)[0] || session.name;

  return (
    <div className="account-overview">
      <header className="account-header">
        <p className="account-header__kicker">
          <span>My Account</span>
          <span className="account-header__rule" aria-hidden />
        </p>
        <h1 className="account-header__title">Welcome, {firstName}</h1>
        <p className="account-header__subtitle">
          Manage your commissions, consultations, and personal details in one place.
        </p>
      </header>

      <section className="account-summary" aria-label="Account summary">
        <Link href="/account/commissions" className="account-stat">
          <span className="account-stat__icon" aria-hidden>
            <Icon name="filePen" />
          </span>
          <span className="account-stat__body">
            <span className="account-stat__value">{commissionCount}</span>
            <span className="account-stat__label">Commissions</span>
          </span>
          <Icon name="chevronRight" className="account-stat__arrow" />
        </Link>

        <Link href="/account/calls" className="account-stat">
          <span className="account-stat__icon" aria-hidden>
            <Icon name="phone" />
          </span>
          <span className="account-stat__body">
            <span className="account-stat__value">{scheduledCalls.length}</span>
            <span className="account-stat__label">Calls</span>
          </span>
          <Icon name="chevronRight" className="account-stat__arrow" />
        </Link>

        <Link href="/wishlist" className="account-stat">
          <span className="account-stat__icon" aria-hidden>
            <Icon name="heart" />
          </span>
          <span className="account-stat__body">
            <span className="account-stat__value">{wishlistCount}</span>
            <span className="account-stat__label">Wishlist</span>
          </span>
          <Icon name="chevronRight" className="account-stat__arrow" />
        </Link>

        <Link href="/account/balance" className="account-stat">
          <span className="account-stat__icon" aria-hidden>
            <Icon name="wallet" />
          </span>
          <span className="account-stat__body">
            <span className="account-stat__value">Balance</span>
            <span className="account-stat__label">Funds & deposits</span>
          </span>
          <Icon name="chevronRight" className="account-stat__arrow" />
        </Link>
      </section>

      <section className="account-card" aria-labelledby="your-commissions-heading">
        <div className="account-card__head">
          <h2 id="your-commissions-heading" className="account-card__title">
            Your Commissions
          </h2>
          <Link href="/account/commissions" className="account-card__link">
            <span>View all commissions</span>
            <Icon name="chevronRight" className="account-card__link-icon" />
          </Link>
        </div>

        {commissions.length === 0 ? (
          <div className="account-empty">
            <span className="account-empty__icon" aria-hidden>
              <Icon name="hammer" />
            </span>
            <h3 className="account-empty__title">Bring your vision to glass</h3>
            <p className="account-empty__text">
              Transform a meaningful photograph, personal story or creative vision into a bespoke glass artwork. Your
              commission requests will appear here.
            </p>
            <Link href="/commissions/new" className="account-btn account-btn--primary account-empty__cta">
              <span>Start a Commission</span>
              <Icon name="arrow" className="account-btn__arrow" />
            </Link>
          </div>
        ) : (
          <ul className="account-list">
            {commissions.map((item) => {
              const isDraft = item.status === "DRAFT";
              return (
                <li key={item.id} className="account-list__row">
                  <div className="account-list__main">
                    <p className="account-list__title">{item.reference}</p>
                    <p className="account-list__meta">
                      <span>Updated {formatWhen(item.updatedAt)}</span>
                    </p>
                  </div>
                  <div className="account-list__right">
                    <span className="account-status">{statusLabel(item.status)}</span>
                    <Link
                      href={isDraft ? "/commissions/new" : `/commissions/confirmation/${item.reference}`}
                      className="account-row-link"
                    >
                      {isDraft ? "Continue Draft →" : "View Commission →"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {scheduledCalls.length > 0 && (
        <section className="account-card" aria-labelledby="scheduled-calls-heading">
          <div className="account-card__head">
            <h2 id="scheduled-calls-heading" className="account-card__title">
              Scheduled Calls
            </h2>
            <Link href="/account/calls" className="account-card__link">
              <span>View all calls</span>
              <Icon name="chevronRight" className="account-card__link-icon" />
            </Link>
          </div>

          <AccountCallsList initialCalls={scheduledCalls} />
        </section>
      )}
    </div>
  );
}
