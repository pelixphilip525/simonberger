"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { statusLabel } from "@/lib/utils";

const POLL_MS = 5000;
const TOAST_MS = 9000;

type UserActivityPayload = {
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
    case "CANCELLED":
      return "cancelled";
    default:
      return "updated";
  }
}

/**
 * Keeps signed-in collectors in sync with studio updates (messages, order stages,
 * quotes, commissions, and scheduled calls) without manual page reloads.
 */
export function UserLiveSync({ enabled }: { enabled: boolean }) {
  const router = useRouter();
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
    if (!enabled) return;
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

        if (data.latestReply && data.latestReply.id !== prev.latestReply?.id) {
          updates.push({
            title: "New message from the studio",
            detail: `Reply regarding “${data.latestReply.topic}”.`,
            href: "/account",
            cta: "View",
          });
        }

        if (
          data.latestOrder &&
          (data.latestOrder.id !== prev.latestOrder?.id ||
            data.latestOrder.updatedAt !== prev.latestOrder?.updatedAt)
        ) {
          updates.push({
            title: `Order ${data.latestOrder.reference} updated`,
            detail: `Current stage: ${statusLabel(data.latestOrder.status)}.`,
            href: `/checkout/confirmation/${data.latestOrder.reference}`,
            cta: "View order",
          });
        }

        if (
          data.latestCall &&
          (data.latestCall.id !== prev.latestCall?.id ||
            data.latestCall.updatedAt !== prev.latestCall?.updatedAt)
        ) {
          updates.push({
            title: "Consultation call updated",
            detail: `Your call on ${data.latestCall.preferredDate} at ${data.latestCall.preferredTime} was ${callStatusText(data.latestCall.status)}.`,
            href: "/account/calls",
            cta: "View calls",
          });
        }

        if (
          data.latestCommission &&
          (data.latestCommission.id !== prev.latestCommission?.id ||
            data.latestCommission.updatedAt !== prev.latestCommission?.updatedAt)
        ) {
          updates.push({
            title: `Commission ${data.latestCommission.reference} updated`,
            detail: `Status: ${statusLabel(data.latestCommission.status)}.`,
            href: "/account/commissions",
            cta: "View",
          });
        }

        if (updates.length > 0) {
          pushNotices(updates);
          router.refresh();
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
  }, [enabled, router]);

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
