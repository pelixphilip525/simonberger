"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DeskCounts } from "@/lib/admin-counts";

type ToastTone = "normal" | "warning" | "error";

type ActivityPayload = {
  counts: {
    unreadMessages: number;
    callRequests: number;
    newCommissions: number;
    ordersAwaitingPayment: number;
    latePayments: number;
  };
  latestMessage: {
    id: string;
    name: string;
    topic: string;
    createdAt: string;
    unread: boolean;
  } | null;
  latestCall: {
    id: string;
    name: string;
    status: string;
    productTitle: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
};

const NOTICE_MAP: Record<string, { text: string; tone: ToastTone }> = {
  sent: { text: "Reply sent by email and saved under the message.", tone: "normal" },
  saved: { text: "Changes saved.", tone: "normal" },
  "reply-saved": {
    text: "Reply saved to the outbox. Configure SMTP in .env to deliver email.",
    tone: "warning",
  },
  failed: { text: "Could not send the email. Check your mail settings.", tone: "error" },
  empty: { text: "Write a reply before sending.", tone: "warning" },
  "marked-read": { text: "Message marked as read.", tone: "normal" },
  "marked-unread": { text: "Message marked as unread.", tone: "normal" },
  "all-read": { text: "All messages marked as read.", tone: "normal" },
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
  "product-saved": { text: "Work saved.", tone: "normal" },
  "call-updated": { text: "Call schedule updated.", tone: "normal" },
  "order-updated": { text: "Order updated.", tone: "normal" },
  "commission-updated": { text: "Commission updated.", tone: "normal" },
  "wallet-saved": { text: "Wallet settings saved.", tone: "normal" },
  "content-saved": { text: "Site content saved.", tone: "normal" },
  "option-saved": { text: "Commission option saved.", tone: "normal" },
  "shipping-saved": { text: "Shipping method saved.", tone: "normal" },
  "payment-accepted": { text: "Late payment accepted.", tone: "normal" },
  "refund-recorded": { text: "Refund recorded.", tone: "normal" },
};

const TOAST_MS = 4000;
const POLL_MS = 7000;
const TOAST_EVENT = "sb-admin-toast";

export function pushAdminToast(text: string, tone: ToastTone = "normal") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { text, tone } }));
}

function useToastController() {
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
    function onEvent(event: Event) {
      const detail = (event as CustomEvent<{ text: string; tone?: ToastTone }>).detail;
      if (!detail?.text) return;
      showToast(detail.text, detail.tone || "normal");
    }
    window.addEventListener(TOAST_EVENT, onEvent);
    return () => window.removeEventListener(TOAST_EVENT, onEvent);
  }, [showToast]);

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

  return { toast, showToast, paused, handleMouseEnter, handleMouseLeave, clearTimer, setToast };
}

const PENDING_NOTICE_KEY = "sb_admin_pending_notice";

export function AdminToast() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast, showToast, paused, handleMouseEnter, handleMouseLeave, clearTimer, setToast } =
    useToastController();

  useEffect(() => {
    const notice = searchParams.get("notice");
    const error = searchParams.get("error");

    if (notice || error) {
      const mappedKey =
        notice === "saved" && pathname.startsWith("/admin/messages") ? "reply-saved" : notice || "";
      const mapped = error
        ? { text: NOTICE_MAP[error]?.text || error, tone: "error" as ToastTone }
        : NOTICE_MAP[mappedKey] || NOTICE_MAP[notice || ""] || {
            text: notice || "",
            tone: "normal" as ToastTone,
          };

      // Survive React Strict Mode remounts: stash, clean the URL, then show once.
      try {
        sessionStorage.setItem(
          PENDING_NOTICE_KEY,
          JSON.stringify({ text: mapped.text, tone: mapped.tone, at: Date.now() }),
        );
      } catch {
        // sessionStorage may be unavailable; fall through and show immediately.
        showToast(mapped.text, mapped.tone);
      }

      const next = new URLSearchParams(searchParams.toString());
      next.delete("notice");
      next.delete("error");
      const qs = next.toString();
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      window.history.replaceState(null, "", `${pathname}${qs ? `?${qs}` : ""}${hash}`);
    }

    try {
      const raw = sessionStorage.getItem(PENDING_NOTICE_KEY);
      if (!raw) return;
      sessionStorage.removeItem(PENDING_NOTICE_KEY);
      const pending = JSON.parse(raw) as { text: string; tone: ToastTone; at: number };
      if (!pending?.text || Date.now() - pending.at > 15000) return;
      showToast(pending.text, pending.tone || "normal");
    } catch {
      // Ignore malformed pending notices.
    }
  }, [pathname, searchParams, showToast]);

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

/** Polls studio activity and refreshes the desk when collectors send messages or book calls. */
export function AdminLiveSync() {
  const router = useRouter();
  const pathname = usePathname();
  const baseline = useRef<ActivityPayload | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function poll() {
      if (cancelled || busy.current || document.visibilityState === "hidden") {
        timer = setTimeout(poll, POLL_MS);
        return;
      }

      busy.current = true;
      try {
        const response = await fetch("/api/admin/activity", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!response.ok) return;
        const data = (await response.json()) as ActivityPayload;
        if (cancelled) return;

        const previous = baseline.current;
        if (!previous) {
          baseline.current = data;
          return;
        }

        let shouldRefresh = false;

        if (
          data.latestMessage &&
          previous.latestMessage &&
          data.latestMessage.id !== previous.latestMessage.id &&
          data.latestMessage.unread
        ) {
          pushAdminToast(
            `New message from ${data.latestMessage.name}: ${data.latestMessage.topic}`,
            "warning",
          );
          shouldRefresh = true;
        } else if (data.latestMessage && !previous.latestMessage && data.latestMessage.unread) {
          pushAdminToast(
            `New message from ${data.latestMessage.name}: ${data.latestMessage.topic}`,
            "warning",
          );
          shouldRefresh = true;
        } else if (data.counts.unreadMessages > previous.counts.unreadMessages) {
          const added = data.counts.unreadMessages - previous.counts.unreadMessages;
          pushAdminToast(
            `${added} new ${added === 1 ? "message" : "messages"} received.`,
            "warning",
          );
          shouldRefresh = true;
        }

        if (
          data.latestCall &&
          previous.latestCall &&
          data.latestCall.id !== previous.latestCall.id &&
          data.latestCall.status === "REQUESTED"
        ) {
          const work = data.latestCall.productTitle ? ` for ${data.latestCall.productTitle}` : "";
          pushAdminToast(`New call request from ${data.latestCall.name}${work}.`, "warning");
          shouldRefresh = true;
        } else if (data.latestCall && !previous.latestCall && data.latestCall.status === "REQUESTED") {
          pushAdminToast(`New call request from ${data.latestCall.name}.`, "warning");
          shouldRefresh = true;
        } else if (data.counts.callRequests > previous.counts.callRequests) {
          const added = data.counts.callRequests - previous.counts.callRequests;
          pushAdminToast(
            `${added} new call ${added === 1 ? "request" : "requests"} awaiting confirmation.`,
            "warning",
          );
          shouldRefresh = true;
        }

        if (
          data.counts.newCommissions > previous.counts.newCommissions ||
          data.counts.ordersAwaitingPayment > previous.counts.ordersAwaitingPayment ||
          data.counts.latePayments > previous.counts.latePayments
        ) {
          shouldRefresh = true;
        }

        baseline.current = data;

        if (shouldRefresh) {
          router.refresh();
        }
      } catch {
        // Keep polling; transient network issues should not break the desk.
      } finally {
        busy.current = false;
        if (!cancelled) timer = setTimeout(poll, POLL_MS);
      }
    }

    function onVisible() {
      if (document.visibilityState === "visible") poll();
    }

    document.addEventListener("visibilitychange", onVisible);
    poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, pathname]);

  return null;
}

export function AdminAlertBar({ counts }: { counts: DeskCounts }) {
  const [dismissed, setDismissed] = useState(false);
  const signature = [
    counts.latePayments,
    counts.unreadMessages,
    counts.callRequests,
    counts.newCommissions,
    counts.ordersAwaitingPayment,
  ].join(":");

  useEffect(() => {
    setDismissed(false);
  }, [signature]);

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
      className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-2.5 text-sm ${
        hasUrgent
          ? "border-[#E5CFCB] bg-[#FBF5F3] text-[#8A3B34]"
          : "border-line bg-sand/50 text-ink"
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone">
          Attention
        </span>
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            className="font-medium text-teal underline decoration-teal/30 underline-offset-4 transition hover:decoration-teal"
          >
            {item.label}
          </Link>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss alerts"
        className="text-xs text-stone transition hover:text-ink"
      >
        Dismiss
      </button>
    </div>
  );
}
