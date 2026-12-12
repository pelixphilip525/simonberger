"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { DeskCounts } from "@/lib/admin-counts";

type AttentionAction = {
  href: string;
  label: string;
};

function BellRingIcon({ className = "h-[26px] w-[26px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      <path d="M4 2C2.8 3.7 2 5.7 2 8" />
      <path d="M22 8c0-2.3-.8-4.3-2-6" />
    </svg>
  );
}

function ArrowRightIcon({ className = "h-[17px] w-[17px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function CloseIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export function DashboardAttentionBanner({ counts }: { counts: DeskCounts }) {
  const [dismissed, setDismissed] = useState(false);

  const signature = [
    counts.latePayments,
    counts.pendingDeposits,
    counts.unreadMessages,
    counts.callRequests,
    counts.newCommissions,
    counts.ordersAwaitingPayment,
  ].join(":");

  // Re-show whenever new operational alerts arrive.
  useEffect(() => {
    setDismissed(false);
  }, [signature]);

  const actions: AttentionAction[] = [];
  if (counts.latePayments > 0) {
    actions.push({
      href: "/admin/payments",
      label: `${counts.latePayments} late ${counts.latePayments === 1 ? "payment" : "payments"}`,
    });
  }
  if (counts.pendingDeposits > 0) {
    actions.push({
      href: "/admin/payments",
      label: `${counts.pendingDeposits} pending ${counts.pendingDeposits === 1 ? "deposit" : "deposits"}`,
    });
  }
  if (counts.unreadMessages > 0) {
    actions.push({
      href: "/admin/messages?filter=unread",
      label: `${counts.unreadMessages} unread ${counts.unreadMessages === 1 ? "message" : "messages"}`,
    });
  }
  if (counts.callRequests > 0) {
    actions.push({
      href: "/admin/calls?status=REQUESTED",
      label: `${counts.callRequests} ${counts.callRequests === 1 ? "call" : "calls"} awaiting confirmation`,
    });
  }
  if (counts.newCommissions > 0) {
    actions.push({
      href: "/admin/commissions",
      label: `${counts.newCommissions} new ${counts.newCommissions === 1 ? "commission" : "commissions"}`,
    });
  }
  if (counts.ordersAwaitingPayment > 0) {
    actions.push({
      href: "/admin/orders",
      label: `${counts.ordersAwaitingPayment} ${counts.ordersAwaitingPayment === 1 ? "order" : "orders"} awaiting payment`,
    });
  }

  if (dismissed || actions.length === 0) return null;

  return (
    <section
      role="status"
      aria-label="Operational priorities"
      className="relative flex w-full flex-col gap-3 rounded-[14px] border border-[#DEDAD4] bg-[#EEECE3] px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:gap-4"
    >
      <div className="flex items-center gap-4 pr-10 lg:pr-0">
        <span className="shrink-0 text-[#103F38]">
          <BellRingIcon />
        </span>
        <span className="hidden h-9 w-px shrink-0 bg-[#D7D2CC] sm:inline-block" aria-hidden="true" />
        <h2 className="font-serif text-[20px] sm:text-[22px] font-medium leading-tight text-[#171917] whitespace-nowrap">
          Needs your attention
        </h2>
      </div>

      <div className="flex flex-1 flex-wrap items-center gap-2.5 sm:gap-3">
        {actions.map((action) => (
          <Link
            key={`${action.href}-${action.label}`}
            href={action.href}
            prefetch={false}
            className="group inline-flex min-h-[44px] w-full sm:w-auto items-center justify-between sm:justify-center gap-3 rounded-[10px] bg-[#103F38] px-5 text-[13.5px] font-semibold text-white transition-colors duration-[180ms] hover:bg-[#185349] active:bg-[#0B302A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38] focus-visible:ring-offset-2"
          >
            <span>{action.label}</span>
            <ArrowRightIcon className="h-[17px] w-[17px] shrink-0 transition-transform duration-[180ms] group-hover:translate-x-[3px] motion-reduce:transform-none" />
          </Link>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss dashboard attention notice"
        className="absolute right-2.5 top-2.5 inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[8px] text-[#62645F] transition-colors duration-[180ms] hover:bg-[#E5E2D9] hover:text-[#171917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38]/40 lg:static"
      >
        <CloseIcon />
      </button>
    </section>
  );
}
