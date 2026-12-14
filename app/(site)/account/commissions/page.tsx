import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatWhen, statusLabel } from "@/lib/utils";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Commissions" };

export default async function AccountCommissionsPage() {
  const session = await requireUser();
  const rows = await prisma.commission.findMany({
    where: { userId: session.id, status: { not: "CANCELLED" } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="account-overview">
      <header className="account-header">
        <p className="account-header__kicker">
          <span>Account</span>
          <span className="account-header__rule" aria-hidden />
        </p>
        <h1 className="account-header__title">Commissions</h1>
        <p className="account-header__subtitle">Review your bespoke commission briefs and drafts.</p>
      </header>

      <section className="account-card">
        {rows.length === 0 ? (
          <div className="account-empty">
            <span className="account-empty__icon" aria-hidden>
              <Icon name="hammer" />
            </span>
            <h2 className="account-empty__title">Bring your vision to glass</h2>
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
            {rows.map((row) => {
              const isDraft = row.status === "DRAFT";
              return (
                <li key={row.id} className="account-list__row">
                  <div className="account-list__main">
                    <p className="account-list__title">{row.reference}</p>
                    <p className="account-list__meta">
                      <span>Updated {formatWhen(row.updatedAt)}</span>
                    </p>
                  </div>
                  <div className="account-list__right">
                    <span className="account-status">{statusLabel(row.status)}</span>
                    <Link
                      href={isDraft ? "/commissions/new" : `/commissions/confirmation/${row.reference}`}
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
    </div>
  );
}
