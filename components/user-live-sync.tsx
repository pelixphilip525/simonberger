"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useUi } from "@/components/providers";
import { formatUsd, statusLabel } from "@/lib/utils";

const POLL_MS = 15000;
const TOAST_MS = 9000;

type UserActivityPayload = {
  studioEvent: {
    id: string;
    kind: "order" | "commission";
    reference: string;
    toStatus: string;
    createdAt: string;
  } | null;
  latestOrder: {
    id: string;
    reference: string;
    status: string;
    paymentStatus: string;
    totalCents: number | null;
    updatedAt: string;
  } | null;
  latestCommission: {
    id: string;
    reference: string;
    status: string;
    paymentStatus: string;
    payableCents: number | null;
    updatedAt: string;
  } | null;
  latestReply: {
    id: string;
    topic: string;
    createdAt: string;
  } | null;
  latestCall: {
    id: string;
    status: string;
    preferredDate: string;
    preferredTime: string;
    updatedAt: string;
  } | null;
};

type LiveNotification = {
  key: string;
  title: string;
  detail: string;
  href: string;
  cta: string;
};

function callStatusText(status: string) {
  switch (status) {
    case "CONFIRMED":
      return "confirmed";
    case "COMPLETED":
      return "marked completed";
    default:
      return "updated";
  }
}

/**
 * Keeps signed-in collectors informed of STUDIO updates (replies, stage changes,
 * confirmed prices, and call confirmations) without reloading the page.
 * Changes the collector makes themselves (drafts, submissions, bookings, cancellations,
 * and their own payments) are intentionally not announced.
 */
export function UserLiveSync({ enabled }: { enabled?: boolean }) {
  const router = useRouter();
  const { user, sessionReady } = useUi();
  const active = enabled ?? Boolean(sessionReady && user);
  const baseline = useRef<UserActivityPayload | null>(null);
  const busy = useRef(false);
  const paused = useRef(false);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const [notices, setNotices] = useState<LiveNotification[]>([]);

  function dismiss(key: string) {
    const existing = timers.current.get(key);
    if (existing) {
      clearTimeout(existing);
      timers.current.delete(key);
    }
    setNotices((prev) => prev.filter((item) => item.key !== key));
  }

  function scheduleDismiss(key: string) {
    const existing = timers.current.get(key);
    if (existing) clearTimeout(existing);
    const id = setTimeout(() => {
      if (paused.current) {
        scheduleDismiss(key);
        return;
      }
      dismiss(key);
    }, TOAST_MS);
    timers.current.set(key, id);
  }

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;
    const activeTimers = timers.current;

    function pushNotices(incoming: Omit<LiveNotification, "key">[]) {
      if (incoming.length === 0) return;
      const stamped = incoming.map((item, idx) => ({
        ...item,
        key: `${Date.now()}-${idx}-${item.href}`,
      }));
      setNotices((prev) => [...prev, ...stamped].slice(-3));
      for (const item of stamped) {
        scheduleDismiss(item.key);
      }
    }

    async function poll() {
      if (cancelled || busy.current || document.visibilityState === "hidden") {
        if (!cancelled) pollTimer = setTimeout(poll, POLL_MS);
        return;
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        if (!cancelled) pollTimer = setTimeout(poll, POLL_MS);
        return;
      }

      busy.current = true;
      try {
        const res = await fetch("/api/account/activity", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!res.ok) return;
        const data = (await res.json()) as UserActivityPayload;
        if (cancelled) return;

        const prev = baseline.current;
        baseline.current = data;
        if (!prev) return;

        const updates: Omit<LiveNotification, "key">[] = [];

        // 1. New studio reply to a collector message.
        if (data.latestReply && data.latestReply.id !== prev.latestReply?.id) {
          updates.push({
            title: "New message from the studio",
            detail: `Reply regarding “${data.latestReply.topic}”.`,
            href: "/account",
            cta: "View",
          });
        }

        // 2. Studio confirmed a price on the same commission (collectors cannot set prices).
        const priceCommission =
          data.latestCommission && prev.latestCommission && data.latestCommission.id === prev.latestCommission.id
            ? data.latestCommission
            : null;
        const priceConfirmed =
          priceCommission !== null &&
          priceCommission.payableCents != null &&
          priceCommission.payableCents !== prev.latestCommission?.payableCents;

        // 3. Studio changed an order or commission stage (admin-written events only).
        const studio = data.studioEvent;
        const stageChanged = Boolean(studio && studio.id !== prev.studioEvent?.id);
        const stageIncludesPrice = stageChanged && studio?.kind === "commission" && priceConfirmed;

        if (studio && stageChanged) {
          const isCommission = studio.kind === "commission";
          const priceLine =
            stageIncludesPrice && priceCommission?.payableCents != null
              ? `Confirmed price: ${formatUsd(priceCommission.payableCents)}. `
              : "";
          updates.push({
            title: isCommission
              ? `Update on your commission ${studio.reference}`
              : `Update on your order ${studio.reference}`,
            detail: `${priceLine}Current stage: ${statusLabel(studio.toStatus)}.`,
            href: isCommission ? "/account/commissions" : `/checkout/confirmation/${studio.reference}`,
            cta: isCommission ? "View commission" : "View order",
          });
        }

        // 4. Price confirmed without a stage change (announced once, separately).
        if (priceConfirmed && priceCommission?.payableCents != null && !stageIncludesPrice) {
          updates.push({
            title: `Price confirmed for commission ${priceCommission.reference}`,
            detail: `The studio has confirmed your artwork price: ${formatUsd(priceCommission.payableCents)}.`,
            href: "/account/commissions",
            cta: "View commission",
          });
        }

        // 5. Studio confirmed or completed a call (the collector's own booking or cancellation is ignored).
        const call = data.latestCall;
        if (
          call &&
          prev.latestCall &&
          call.id === prev.latestCall.id &&
          call.status !== prev.latestCall.status &&
          (call.status === "CONFIRMED" || call.status === "COMPLETED")
        ) {
          updates.push({
            title: "Consultation call update",
            detail: `Your call on ${call.preferredDate} at ${call.preferredTime} was ${callStatusText(call.status)}.`,
            href: "/account/calls",
            cta: "View calls",
          });
        }

        if (updates.length > 0) {
          pushNotices(updates);
          if (window.location.pathname.startsWith("/account") || window.location.pathname.startsWith("/checkout")) {
            router.refresh();
          }
        }
      } catch {
        /* Network blip — retry on next interval. */
      } finally {
        busy.current = false;
        if (!cancelled) pollTimer = setTimeout(poll, POLL_MS);
      }
    }

    function onFocusOrVisible() {
      if (document.visibilityState === "visible" && !busy.current) {
        if (pollTimer) clearTimeout(pollTimer);
        poll();
      }
    }

    poll();
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      cancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
      for (const id of activeTimers.values()) clearTimeout(id);
      activeTimers.clear();
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, router]);

  if (notices.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2.5"
      onMouseEnter={() => {
        paused.current = true;
      }}
      onMouseLeave={() => {
        paused.current = false;
      }}
    >
      {notices.map((notice) => (
        <div
          key={notice.key}
          role="status"
          className="rounded-xl border border-[#C8D2C5] bg-[#FAF7F3] p-4 shadow-[0_8px_24px_rgba(36,30,23,0.12)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-[#171917]">{notice.title}</p>
              <p className="text-xs leading-relaxed text-[#62645F]">{notice.detail}</p>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismiss(notice.key)}
              className="shrink-0 px-1 text-base leading-none text-[#62645F] hover:text-[#171917]"
            >
              ×
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end">
            <Link
              href={notice.href}
              onClick={() => dismiss(notice.key)}
              className="inline-flex items-center rounded-md bg-[#103F38] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#185349]"
            >
              {notice.cta} →
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
