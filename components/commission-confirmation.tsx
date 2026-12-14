"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";
import { PaymentPanel } from "@/components/payment-panel";
import { CancelCommissionButton } from "@/components/cancel-commission-button";
import { ORDER_STEPS, statusLabel } from "@/lib/utils";

const STEP_ICONS: Record<string, string> = {
  RECEIVED: "clipboardCheck",
  PAYMENT_CONFIRMED: "wallet",
  DESIGN_PREPARATION: "pen",
  PRODUCTION: "hammer",
  QUALITY_INSPECTION: "shieldCheck",
  DISPATCHED: "truck",
  DELIVERED: "packageCheck",
};

export function CommissionConfirmationView({
  commissionId,
  reference,
  status,
  paymentStatus,
  payableCents,
  payableLabel,
  canPay,
  uploadCount,
  timelineNote,
  contactEmail,
}: {
  commissionId: string;
  reference: string;
  status: string;
  paymentStatus: string;
  payableCents?: number | null;
  payableLabel: string | null;
  canPay: boolean;
  uploadCount: number;
  timelineNote: string | null;
  contactEmail: string | null;
}) {
  const ui = useUi();
  const [copied, setCopied] = useState(false);
  const isCancelled = status === "CANCELLED";
  const canCancel = !isCancelled && paymentStatus !== "PAID";

  const normalized =
    status === "SUBMITTED" || status === "IN_REVIEW" || status === "QUOTED" ? "RECEIVED" : status;
  const activeIndex = ORDER_STEPS.findIndex(([key]) => key === normalized);

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      ui.setNotice("Commission reference copied.", "normal");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      ui.setNotice("Unable to copy reference.", "warning");
    }
  }

  return (
    <div className="cm-confirm-page page-shell">
      <section className="cm-confirm-hero">
        <div className="cm-confirm-hero__texture" aria-hidden />
        <div className="cm-confirm-hero__icon" aria-hidden>
          <Icon name="circleCheck" />
        </div>
        <p className="cm-confirm-hero__kicker">Commission Received</p>
        <h1 className="cm-confirm-hero__title">Your Artistic Journey Begins</h1>
        <p className="cm-confirm-hero__desc">
          Your commission brief and reference files have been submitted to the studio.
        </p>

        <div className="cm-confirm-ref">
          <span className="cm-confirm-ref__label">Commission Reference</span>
          <div className="cm-confirm-ref__row">
            <span className="cm-confirm-ref__code">{reference}</span>
            <button
              type="button"
              className="cm-confirm-ref__copy"
              onClick={copyReference}
              aria-label="Copy commission reference"
            >
              <Icon name={copied ? "check" : "copy"} className="h-4 w-4" />
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>

        <dl className="cm-confirm-summary">
          <div className="cm-confirm-summary__item">
            <dt>Reference Files</dt>
            <dd>
              {uploadCount} attached file{uploadCount === 1 ? "" : "s"}
            </dd>
          </div>
          <div className="cm-confirm-summary__item">
            <dt>Current Status</dt>
            <dd>{statusLabel(status)}</dd>
          </div>
          {contactEmail && (
            <div className="cm-confirm-summary__item">
              <dt>Studio Correspondence</dt>
              <dd>{contactEmail}</dd>
            </div>
          )}
          {timelineNote && (
            <div className="cm-confirm-summary__item">
              <dt>Studio Timeline Note</dt>
              <dd>{timelineNote}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="cm-journey" aria-labelledby="cm-journey-heading">
        <div className="cm-journey__head">
          <h2 id="cm-journey-heading" className="cm-journey__title">
            Your Commission Journey
          </h2>
          <p className="cm-journey__desc">Follow your artwork from initial submission to delivery.</p>
        </div>

        {status === "CANCELLED" ? (
          <p className="cm-journey__cancelled">This commission has been cancelled.</p>
        ) : (
          <ol className="cm-timeline">
            {ORDER_STEPS.map(([key, label], index) => {
              const completed = activeIndex > index;
              const current = activeIndex === index;
              const stateClass = completed ? "is-done" : current ? "is-current" : "is-upcoming";
              return (
                <li key={key} className={`cm-timeline__step ${stateClass}`} aria-current={current ? "step" : undefined}>
                  <div className="cm-timeline__marker" aria-hidden>
                    <Icon name={completed ? "check" : STEP_ICONS[key] || "clipboardCheck"} className="h-5 w-5" />
                  </div>
                  <div className="cm-timeline__copy">
                    <span className="cm-timeline__label">{label}</span>
                    {current && <span className="cm-timeline__badge">Current stage</span>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section
        className={`cm-pay-status${paymentStatus === "PAID" ? " is-paid" : ""}`}
        aria-labelledby="cm-pay-status-heading"
      >
        <div className="cm-pay-status__icon" aria-hidden>
          <Icon name={paymentStatus === "PAID" ? "circleCheck" : "wallet"} className="h-5 w-5" />
        </div>
        <div className="cm-pay-status__body">
          <h2 id="cm-pay-status-heading" className="cm-pay-status__title">
            {paymentStatus === "PAID"
              ? "Payment Confirmed"
              : payableLabel
                ? `Payment Open — ${payableLabel}`
                : "Payment not requested yet"}
          </h2>
          <p className="cm-pay-status__text">
            {paymentStatus === "PAID"
              ? "Your payment has been received. You can follow production updates from your account."
              : payableLabel
                ? "The studio has confirmed the amount for your commission. You may complete payment below or from your account."
                : "The studio will confirm an amount before payment becomes available. You can follow your commission from your account."}
          </p>
        </div>
      </section>

      {canPay && (
        <div className="cm-confirm-payment-panel">
          <PaymentPanel
            commissionId={commissionId}
            canPay={canPay}
            amountCents={payableCents}
            amountLabel={payableLabel}
            reason="The studio will confirm an amount before payment opens. You can follow the commission from your account."
          />
        </div>
      )}

      {canCancel && (
        <div className="cm-confirm-cancel">
          <p className="cm-confirm-cancel__text">
            You can cancel this commission any time before payment is completed.
          </p>
          <CancelCommissionButton
            id={commissionId}
            reference={reference}
            className="cm-confirm-cancel__btn"
          >
            Cancel commission
          </CancelCommissionButton>
        </div>
      )}

      <div className="cm-confirm-actions">
        <Link href="/account/commissions" className="cm-btn cm-btn--primary">
          <span>View My Commissions</span>
          <Icon name="arrowRight" className="h-[18px] w-[18px]" />
        </Link>
        <Link href="/works" className="cm-confirm-actions__secondary">
          Continue Exploring the Collection
        </Link>
      </div>
    </div>
  );
}
