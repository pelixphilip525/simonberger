"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DeskCounts } from "@/lib/admin-counts";

type ToastTone = "normal" | "warning" | "error";

const NOTICE_MAP: Record<string, { text: string; tone: ToastTone }> = {
  sent: { text: "Reply sent by email and saved under the message.", tone: "normal" },
  saved: { text: "Changes saved.", tone: "normal" },
  failed: { text: "Could not send the email. Check your mail settings.", tone: "error" },
  empty: { text: "Write a reply before sending.", tone: "warning" },
  name: { text: "Enter a name of at least two characters.", tone: "warning" },
  email: { text: "Enter a valid email address.", tone: "warning" },
  "email-taken": { text: "Another account already uses that email address.", tone: "error" },
  "role-saved": { text: "Account role updated. Active sessions were signed out.", tone: "normal" },
  role: { text: "Invalid role.", tone: "error" },
  self: { text: "You cannot apply that action to your own administrator account.", tone: "warning" },
  "reset-sent": { text: "Password reset email sent.", tone: "normal" },
  "reset-failed": { text: "Could not send the password reset email.", tone: "error" },
  "signed-out": { text: "Customer signed out of all devices.", tone: "normal" },
  suspended: { text: "Account suspended. The customer can no longer sign in.", tone: "normal" },
  reactivated: { text: "Account reactivated. The customer can sign in again.", tone: "normal" },
  "main-updated": { text: "Main photograph updated.", tone: "normal" },
  "image-removed": { text: "Photograph removed from this work.", tone: "normal" },
  archived: { text: "Work archived and hidden from the website.", tone: "normal" },
  "call-updated": { text: "Call schedule updated.", tone: "normal" },
};

const TOAST_MS = 3500;

export function AdminToast() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [toast, setToast] = useState<{ text: string; tone: ToastTone; key: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remainingRef = useRef(TOAST_MS);
  const startedAtRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastTone) => {
      clearTimer();
      setPaused(false);
      remainingRef.current = TOAST_MS;
      startedAtRef.current = Date.now();
      setToast({ text, tone, key: Date.now() });
      timerRef.current = setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, TOAST_MS);
    },
    [clearTimer],
  );

  useEffect(() => {
    const notice = searchParams.get("notice");
    const error = searchParams.get("error");
    if (!notice && !error) return;

    if (error) {
      showToast(NOTICE_MAP[error]?.text || error, "error");
    } else if (notice) {
      const mapped = NOTICE_MAP[notice];
      showToast(mapped ? mapped.text : notice, mapped ? mapped.tone : "normal");
    }

    const next = new URLSearchParams(searchParams.toString());
    next.delete("notice");
    next.delete("error");
    const qs = next.toString();
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    window.history.replaceState(null, "", `${pathname}${qs ? `?${qs}` : ""}${hash}`);
  }, [pathname, searchParams, showToast]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  function handleMouseEnter() {
    if (!timerRef.current) return;
    clearTimer();
    const elapsed = Date.now() - startedAtRef.current;
    remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    setPaused(true);
  }

  function handleMouseLeave() {
    if (!toast || remainingRef.current <= 0) {
      setToast(null);
      return;
    }
    setPaused(false);
    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, remainingRef.current);
  }

  if (!toast) return null;

  return (
    <div
      key={toast.key}
      role="alert"
      className={`studio-toast studio-toast--${toast.tone}${paused ? " is-paused" : ""}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="studio-toast__body">
        <p className="studio-toast__text">{toast.text}</p>
        <button
          type="button"
          className="studio-toast__close"
          aria-label="Close alert"
          onClick={() => {
            clearTimer();
            setToast(null);
          }}
        >
          ×
        </button>
      </div>
      <div className="studio-toast__track" aria-hidden>
        <div className="studio-toast__bar" style={{ animationDuration: `${TOAST_MS}ms` }} />
      </div>
    </div>
  );
}

export function AdminAlertBar({ counts }: { counts: DeskCounts }) {
  const [dismissed, setDismissed] = useState(false);

  const items: { href: string; label: string; urgent?: boolean }[] = [];
  if (counts.latePayments > 0) {
    items.push({
      href: "/admin/payments",
      label: `${counts.latePayments} late ${counts.latePayments === 1 ? "payment" : "payments"}`,
      urgent: true,
    });
  }
  if (counts.unreadMessages > 0) {
    items.push({
      href: "/admin/messages?filter=unread",
      label: `${counts.unreadMessages} unread ${counts.unreadMessages === 1 ? "message" : "messages"}`,
    });
  }
  if (counts.callRequests > 0) {
    items.push({
      href: "/admin/calls?status=REQUESTED",
      label: `${counts.callRequests} ${counts.callRequests === 1 ? "call" : "calls"} awaiting confirmation`,
    });
  }
  if (counts.newCommissions > 0) {
    items.push({
      href: "/admin/commissions",
      label: `${counts.newCommissions} new ${counts.newCommissions === 1 ? "commission" : "commissions"}`,
    });
  }
  if (counts.ordersAwaitingPayment > 0) {
    items.push({
      href: "/admin/orders",
      label: `${counts.ordersAwaitingPayment} ${counts.ordersAwaitingPayment === 1 ? "order" : "orders"} awaiting payment`,
    });
  }

  if (dismissed || items.length === 0) return null;

  const hasUrgent = items.some((item) => item.urgent);

  return (
    <div
      role="status"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-sm ${
        hasUrgent
          ? "border-red-900/25 bg-red-950/[0.04] text-red-950"
          : "border-amber-900/20 bg-amber-50/80 text-amber-950"
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] opacity-75">
          Alerts
        </span>
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            className="font-medium underline decoration-current/35 underline-offset-4 transition hover:decoration-current"
          >
            {item.label}
          </Link>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss alerts"
        className="text-xs opacity-70 transition hover:opacity-100"
      >
        Dismiss
      </button>
    </div>
  );
}
