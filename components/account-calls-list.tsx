"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";
import { api } from "@/lib/client";

export type CollectorCall = {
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
  updatedAt?: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function isVisibleOnUserSide(call: CollectorCall) {
  if (call.status !== "CANCELLED") return true;
  const stamp = call.updatedAt ? new Date(call.updatedAt).getTime() : NaN;
  if (Number.isNaN(stamp)) return false;
  return Date.now() - stamp < DAY_MS;
}

function statusLabel(status: string) {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());
}

function downloadIcs(call: CollectorCall) {
  const dateCompact = call.preferredDate.replace(/-/g, "");
  const [hh = "14", mm = "00"] = call.preferredTime.split(":");
  const start = `${dateCompact}T${hh.padStart(2, "0")}${mm.padStart(2, "0")}00`;
  const endHour = String((Number(hh) + 1) % 24).padStart(2, "0");
  const end = `${dateCompact}T${endHour}${mm.padStart(2, "0")}00`;
  const summary = call.productTitle
    ? `Simon Berger Studio — ${call.productTitle}`
    : "Simon Berger Studio — Private Consultation";
  const desc = [
    `Channel: ${call.channel}`,
    call.meetingLink ? `Meeting Link: ${call.meetingLink}` : null,
    call.notes ? `Notes: ${call.notes}` : null,
  ]
    .filter(Boolean)
    .join("\\n");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Simon Berger Studio//Call Schedule//EN",
    "BEGIN:VEVENT",
    `UID:${call.id}@simonberger.art`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    call.meetingLink ? `LOCATION:${call.meetingLink}` : `LOCATION:${call.channel}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `studio-call-${call.preferredDate}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function AccountCallsList({ initialCalls }: { initialCalls: CollectorCall[] }) {
  const ui = useUi();
  const [calls, setCalls] = useState<CollectorCall[]>(initialCalls);
  const [busyId, setBusyId] = useState<string | null>(null);
  const known = useRef(new Map(initialCalls.map((call) => [call.id, call.status])));

  useEffect(() => {
    setCalls(initialCalls);
    known.current = new Map(initialCalls.map((call) => [call.id, call.status]));
  }, [initialCalls]);

  // Keep the collector account in sync when the studio confirms, completes, or cancels a call.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function poll() {
      if (cancelled || document.visibilityState === "hidden") {
        timer = setTimeout(poll, 8000);
        return;
      }
      try {
        const data = await api<{ calls: CollectorCall[] }>("/api/calls");
        if (cancelled) return;
        const next = data.calls || [];
        for (const call of next) {
          const previous = known.current.get(call.id);
          if (previous && previous !== call.status) {
            if (call.status === "CONFIRMED") {
              ui.setNotice(
                call.productTitle
                  ? `Your call about ${call.productTitle} has been confirmed.`
                  : "Your studio call has been confirmed.",
                "normal",
              );
            } else if (call.status === "CANCELLED" && previous !== "CANCELLED") {
              ui.setNotice("A studio call was cancelled. Check your call schedule for details.", "warning");
            } else if (call.status === "COMPLETED") {
              ui.setNotice("Your studio call was marked completed.", "normal");
            }
          }
          if (!previous && call.status === "REQUESTED") {
            // Fresh request already known from the form flow; skip toast.
          }
        }
        known.current = new Map(next.map((call) => [call.id, call.status]));
        setCalls(next);
        await ui.refreshCalls().catch(() => undefined);
      } catch {
        // Ignore transient errors while polling.
      } finally {
        if (!cancelled) timer = setTimeout(poll, 8000);
      }
    }

    function onVisible() {
      if (document.visibilityState === "visible") poll();
    }

    document.addEventListener("visibilitychange", onVisible);
    timer = setTimeout(poll, 8000);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ui]);

  async function cancelCall(id: string) {
    if (busyId) return;
    setBusyId(id);
    try {
      await api("/api/calls", {
        method: "PATCH",
        body: JSON.stringify({ id, action: "cancel" }),
      });
      setCalls((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, status: "CANCELLED", updatedAt: new Date().toISOString() } : c,
        ),
      );
      await ui.refreshCalls();
      ui.setNotice("Call request cancelled.", "normal");
    } catch (reason) {
      ui.setNotice(reason instanceof Error ? reason.message : "Could not cancel call.", "error");
    } finally {
      setBusyId(null);
    }
  }

  const visibleCalls = calls.filter(isVisibleOnUserSide);

  if (visibleCalls.length === 0) {
    return (
      <div className="account-empty">
        <span className="account-empty__icon" aria-hidden>
          <Icon name="phone" />
        </span>
        <h3 className="account-empty__title">No scheduled calls yet</h3>
        <p className="account-empty__text">
          Visit any artwork page to schedule a private video, phone, or WhatsApp consultation with the studio.
        </p>
        <Link href="/works" className="account-btn account-btn--primary account-empty__cta">
          <span>Explore Available Works</span>
          <Icon name="arrow" className="account-btn__arrow" />
        </Link>
      </div>
    );
  }

  return (
    <ul className="account-list">
      {visibleCalls.map((call) => {
        const canCancel = call.status === "REQUESTED" || call.status === "CONFIRMED";
        return (
          <li key={call.id} className="account-list__row">
            <div className="account-list__main">
              <p className="account-list__title">
                {call.productTitle && call.productSlug ? (
                  <Link href={`/works/${call.productSlug}`} className="hover:underline">
                    Consultation: {call.productTitle}
                  </Link>
                ) : (
                  "Studio Consultation"
                )}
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
              {call.notes && <p className="mt-1 text-sm text-[#62645F]">{call.notes}</p>}
            </div>

            <div className="account-list__right">
              <span className="account-status">{statusLabel(call.status)}</span>
              <div className="account-list__actions">
                {call.meetingLink && call.status !== "CANCELLED" && (
                  <a href={call.meetingLink} target="_blank" rel="noreferrer" className="account-row-link">
                    Join Call →
                  </a>
                )}
                {call.status !== "CANCELLED" && (
                  <button type="button" onClick={() => downloadIcs(call)} className="account-row-link">
                    Add to Calendar
                  </button>
                )}
                {canCancel && (
                  <button
                    type="button"
                    onClick={() => cancelCall(call.id)}
                    disabled={busyId === call.id}
                    className="account-row-cancel"
                    aria-label={`Cancel call on ${call.preferredDate}`}
                  >
                    {busyId === call.id ? "Cancelling…" : "Cancel call"}
                  </button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
