import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatUsd, formatWhen, statusLabel } from "@/lib/utils";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account" };

export default async function AccountPage() {
  const session = await requireUser();
  const [orders, commissions, orderCount, commissionCount, wishlistCount, scheduledCalls] = await Promise.all([
    prisma.order.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { items: true },
    }),
    prisma.commission.findMany({
      where: { userId: session.id },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.order.count({ where: { userId: session.id } }),
    prisma.commission.count({ where: { userId: session.id } }),
    prisma.wishlistItem.count({ where: { userId: session.id } }),
    prisma.$queryRaw<
      {
        id: string;
        productTitle: string | null;
        preferredDate: string;
        preferredTime: string;
        timezone: string;
        channel: string;
        status: string;
        meetingLink: string | null;
      }[]
    >`
      SELECT c."id", p."title" AS "productTitle", c."preferredDate", c."preferredTime",
             c."timezone", c."channel", c."status", c."meetingLink"
      FROM "CallSchedule" c
      LEFT JOIN "Product" p ON p."id" = c."productId"
      WHERE c."userId" = ${session.id}
      ORDER BY c."preferredDate" ASC, c."preferredTime" ASC
      LIMIT 5
    `,
  ]);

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
          Manage your artwork acquisitions, commissions and personal details in one place.
        </p>
      </header>

      <section className="account-summary" aria-label="Account summary">
        <Link href="/account/orders" className="account-stat">
          <span className="account-stat__icon" aria-hidden>
            <Icon name="bag" />
          </span>
          <span className="account-stat__body">
            <span className="account-stat__value">{orderCount}</span>
            <span className="account-stat__label">Orders</span>
          </span>
          <Icon name="chevronRight" className="account-stat__arrow" />
        </Link>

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
      </section>

      <section className="account-card" aria-labelledby="recent-orders-heading">
        <div className="account-card__head">
          <h2 id="recent-orders-heading" className="account-card__title">
            Recent Orders
          </h2>
          <Link href="/account/orders" className="account-card__link">
            <span>View all orders</span>
            <Icon name="chevronRight" className="account-card__link-icon" />
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="account-empty">
            <span className="account-empty__icon" aria-hidden>
              <Icon name="bag" />
            </span>
            <h3 className="account-empty__title">Your collection begins here</h3>
            <p className="account-empty__text">
              Explore Simon Berger&apos;s original artworks and discover a piece that speaks to you. Your orders will
              appear here.
            </p>
            <Link href="/works" className="account-btn account-btn--primary account-empty__cta">
              <span>Explore the Collection</span>
              <Icon name="arrow" className="account-btn__arrow" />
            </Link>
          </div>
        ) : (
          <ul className="account-list">
            {orders.map((order) => (
              <li key={order.id} className="account-list__row">
                <div className="account-list__main">
                  <p className="account-list__title">
                    {order.items.length > 0 ? order.items.map((item) => item.title).join(", ") : order.reference}
                  </p>
                  <p className="account-list__meta">
                    <span>{order.reference}</span>
                    <span>·</span>
                    <span>{formatWhen(order.createdAt)}</span>
                    <span>·</span>
                    <span>{order.totalCents == null ? "Quote pending" : formatUsd(order.totalCents)}</span>
                  </p>
                </div>
                <div className="account-list__right">
                  <span className="account-status">{statusLabel(order.status)}</span>
                  <Link href={`/checkout/confirmation/${order.reference}`} className="account-row-link">
                    View Order →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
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
            <Link href="/commissions/new" className="account-btn account-btn--secondary account-empty__cta">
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

          <ul className="account-list">
            {scheduledCalls.map((call) => (
              <li key={call.id} className="account-list__row">
                <div className="account-list__main">
                  <p className="account-list__title">
                    {call.productTitle ? `Consultation: ${call.productTitle}` : "Studio Consultation"}
                  </p>
                  <p className="account-list__meta">
                    <span>{call.preferredDate}</span>
                    <span>·</span>
                    <span>
                      {call.preferredTime} ({call.timezone})
                    </span>
                    <span>·</span>
                    <span>{call.channel}</span>
                  </p>
                </div>
                <div className="account-list__right">
                  <span className="account-status">{statusLabel(call.status)}</span>
                  {call.meetingLink && (
                    <a
                      href={call.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="account-row-link"
                    >
                      Join Call →
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
