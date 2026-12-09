import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatUsd, formatWhen, statusLabel } from "@/lib/utils";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

export default async function OrdersPage() {
  const session = await requireUser();
  const orders = await prisma.order.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <div className="account-overview">
      <header className="account-header">
        <p className="account-header__kicker">
          <span>Account</span>
          <span className="account-header__rule" aria-hidden />
        </p>
        <h1 className="account-header__title">Orders</h1>
        <p className="account-header__subtitle">Track your artwork acquisitions and studio orders.</p>
      </header>

      <section className="account-card">
        {orders.length === 0 ? (
          <div className="account-empty">
            <span className="account-empty__icon" aria-hidden>
              <Icon name="bag" />
            </span>
            <h2 className="account-empty__title">Your collection begins here</h2>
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
                    <span>{order.paymentStatus}</span>
                    <span>·</span>
                    <span>{order.totalCents == null ? "Total pending" : formatUsd(order.totalCents)}</span>
                    <span>·</span>
                    <span>{formatWhen(order.createdAt)}</span>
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
    </div>
  );
}
