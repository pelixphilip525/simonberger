"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { SerializedMessage, SerializedReply } from "@/lib/admin-messages";
import { cn, formatWhen } from "@/lib/utils";

type FilterKey = "all" | "unread" | "read";

type NoticeState = {
  tone: "success" | "error";
  text: string;
};

/* ---------- Lucide-style outline icons (1.5px stroke, rounded caps/joins) ---------- */

type IconProps = { className?: string };

function IconCheckCheck({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 6 7 17l-5-5" />
      <path d="m22 10-7.5 7.5L13 16" />
    </svg>
  );
}

function IconMail({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function IconMailOpen({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z" />
      <path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10" />
    </svg>
  );
}

function IconMailCheck({ className = "h-[16px] w-[16px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      <path d="m16 19 2 2 4-4" />
    </svg>
  );
}

function IconReply({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="9 17 4 12 9 7" />
      <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
    </svg>
  );
}

function IconSend({ className = "h-[17px] w-[17px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
      <path d="m21.854 2.147-10.94 10.939" />
    </svg>
  );
}

function IconArrowUpRight({ className = "h-[14px] w-[14px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M7 7h10v10" />
      <path d="M7 17 17 7" />
    </svg>
  );
}

function IconChevronDown({ className = "h-[16px] w-[16px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function IconX({ className = "h-[16px] w-[16px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function IconInbox({ className = "h-8 w-8" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </svg>
  );
}

function IconCircleCheck({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function IconCircleAlert({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  );
}

function IconRefreshCw({ className = "h-[16px] w-[16px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  );
}

/* ---------- Individual Message Card ---------- */

const LONG_MESSAGE_LIMIT = 680;
const COLLAPSED_REPLIES_LIMIT = 3;

function AdminMessageCard({
  message,
  composerOpen,
  draft,
  statusBusy,
  sendingReply,
  replyError,
  onToggleRead,
  onToggleComposer,
  onDraftChange,
  onSendReply,
}: {
  message: SerializedMessage;
  composerOpen: boolean;
  draft: string;
  statusBusy: boolean;
  sendingReply: boolean;
  replyError: string | null;
  onToggleRead: (id: string, nextRead: boolean) => void;
  onToggleComposer: (id: string, nextOpen: boolean) => void;
  onDraftChange: (id: string, value: string) => void;
  onSendReply: (id: string) => void;
}) {
  const [expandedText, setExpandedText] = useState(false);
  const [showAllReplies, setShowAllReplies] = useState(false);

  const isUnread = !message.readAt;
  const isLongMessage = message.message.length > LONG_MESSAGE_LIMIT;
  const displayMessage =
    isLongMessage && !expandedText
      ? `${message.message.slice(0, LONG_MESSAGE_LIMIT).trimEnd()}…`
      : message.message;

  const replies = message.replies;
  const hasCollapsedReplies = replies.length > COLLAPSED_REPLIES_LIMIT && !showAllReplies;
  const visibleReplies: SerializedReply[] = hasCollapsedReplies
    ? replies.slice(replies.length - COLLAPSED_REPLIES_LIMIT)
    : replies;

  const handleCancelComposer = () => {
    if (draft.trim() && !window.confirm("Close the reply composer? Your draft will be kept if you reopen it.")) {
      return;
    }
    onToggleComposer(message.id, false);
  };

  return (
    <article
      id={`message-${message.id}`}
      className={cn(
        "scroll-mt-24 flex w-full flex-col overflow-hidden rounded-[12px] sm:rounded-[14px] border shadow-[0_3px_12px_rgba(36,30,23,0.035)] transition-colors duration-[180ms] ease-out motion-reduce:transition-none",
        isUnread
          ? "border-[#C8D2C5] border-l-[4px] border-l-[#103F38] bg-[#F5F7F2]"
          : "border-[#DEDAD4] bg-[#FAF7F3] hover:border-[#C8D2C5]",
      )}
    >
      {/* Main body area */}
      <div className="p-4 sm:p-5 lg:p-6">
        {/* Card Header: responsive desktop 2-col, mobile structured rows */}
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
          {/* Left: Status pill + Sender info + Metadata */}
          <div className="min-w-0">
            {/* Mobile top row: status pill + read/unread action */}
            <div className="flex items-center justify-between gap-3 sm:hidden">
              <span
                className={cn(
                  "inline-flex min-h-[24px] items-center rounded-full px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.09em]",
                  isUnread ? "bg-[#DFE9D8] text-[#103F38]" : "bg-[#ECE7DF] text-[#62645F]",
                )}
              >
                {isUnread ? "NEW" : "READ"}
              </span>

              <button
                type="button"
                disabled={statusBusy}
                onClick={() => onToggleRead(message.id, isUnread)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#D7D2CC] bg-transparent px-3 text-[12.5px] font-medium text-[#454945] transition-colors duration-[180ms] hover:border-[#103F38] hover:bg-[#E9EDE6] hover:text-[#103F38] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38]/30 disabled:opacity-50"
              >
                {isUnread ? <IconMailCheck className="h-[15px] w-[15px]" /> : <IconMail className="h-[15px] w-[15px]" />}
                <span>{isUnread ? "Mark as read" : "Mark as unread"}</span>
              </button>
            </div>

            {/* Desktop/Tablet row: status pill | sender name + email + metadata */}
            <div className="mt-3 sm:mt-0 sm:flex sm:items-start sm:gap-4">
              <div className="hidden shrink-0 items-center sm:flex sm:pt-0.5">
                <span
                  className={cn(
                    "inline-flex min-h-[24px] min-w-[54px] items-center justify-center rounded-full px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.09em]",
                    isUnread ? "bg-[#DFE9D8] text-[#103F38]" : "bg-[#ECE7DF] text-[#62645F]",
                  )}
                >
                  {isUnread ? "NEW" : "READ"}
                </span>
                <span className="ml-4 h-9 w-px bg-[#DEDAD4]" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <h2 className="font-serif text-[20px] sm:text-[21px] font-semibold leading-[1.3] text-[#171917] [overflow-wrap:anywhere]">
                    {message.name}
                  </h2>
                  <a
                    href={`mailto:${message.email}`}
                    className="text-[13.5px] text-[#62645F] transition-colors duration-150 hover:text-[#103F38] hover:underline underline-offset-4 [overflow-wrap:anywhere]"
                  >
                    {message.email}
                  </a>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] leading-[1.6] text-[#62645F]">
                  <time dateTime={message.createdAt}>{formatWhen(message.createdAt, true)}</time>
                  <span aria-hidden="true">·</span>
                  <span>{message.topic}</span>
                  {message.product && (
                    <>
                      <span aria-hidden="true">·</span>
                      <Link
                        href={`/works/${message.product.slug}`}
                        className="inline-flex items-center gap-1 font-medium text-[#103F38] underline-offset-4 transition-colors duration-150 hover:text-[#185349] hover:underline"
                      >
                        <span>{message.product.title}</span>
                        <IconArrowUpRight className="h-[13.5px] w-[13.5px]" />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right action (Desktop / Tablet) */}
          <div className="hidden shrink-0 sm:block">
            <button
              type="button"
              disabled={statusBusy}
              onClick={() => onToggleRead(message.id, isUnread)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-[8px] border border-[#D7D2CC] bg-transparent px-4 text-[13px] font-medium text-[#454945] transition-colors duration-[180ms] hover:border-[#103F38] hover:bg-[#E9EDE6] hover:text-[#103F38] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38]/30 disabled:opacity-50"
            >
              {isUnread ? "Mark as read" : "Mark as unread"}
            </button>
          </div>
        </div>

        {/* Original Message Content */}
        <div className="mt-[18px] w-full">
          <p className="whitespace-pre-wrap text-[14.5px] leading-[1.75] text-[#454945] [overflow-wrap:anywhere]">
            {displayMessage}
          </p>
          {isLongMessage && (
            <button
              type="button"
              onClick={() => setExpandedText((prev) => !prev)}
              className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-[#103F38] underline-offset-4 hover:text-[#185349] hover:underline"
            >
              {expandedText ? "Show less" : "Read more"}
            </button>
          )}
        </div>

        {/* Studio Reply History */}
        {replies.length > 0 && (
          <section aria-label="Studio replies" className="mt-5 border-t border-[#DEDAD4] pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#62645F]">
                Your replies
              </h3>
              {replies.length > COLLAPSED_REPLIES_LIMIT && (
                <button
                  type="button"
                  onClick={() => setShowAllReplies((prev) => !prev)}
                  className="text-[12.5px] font-medium text-[#103F38] underline-offset-4 hover:text-[#185349] hover:underline"
                >
                  {showAllReplies ? "Show less" : `View all replies (${replies.length})`}
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {visibleReplies.map((reply) => (
                <div
                  key={reply.id}
                  className="rounded-[8px] border-l-[2px] border-l-[#103F38] bg-[#F0EBE4] px-4 py-3.5"
                >
                  <p className="whitespace-pre-wrap text-[14px] leading-[1.7] text-[#454945] [overflow-wrap:anywhere]">
                    {reply.body}
                  </p>
                  <p className="mt-2 text-[12px] leading-[1.5] text-[#62645F]">
                    {reply.delivered ? "Sent" : "Saved"} {formatWhen(reply.createdAt, true)} to {reply.sentTo}
                    {!reply.delivered && " · saved to data/outbox (email not configured)"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Card Footer: Reply by email trigger + Inline Composer */}
      <div className="border-t border-[#DEDAD4] px-4 py-2 sm:px-5 lg:px-6">
        <button
          type="button"
          aria-expanded={composerOpen}
          aria-controls={`composer-${message.id}`}
          onClick={() => onToggleComposer(message.id, !composerOpen)}
          className="inline-flex min-h-[44px] items-center gap-2.5 text-[14px] font-semibold text-[#103F38] transition-colors duration-[180ms] hover:text-[#185349] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38]/30 rounded-[6px]"
        >
          <IconMail className="h-[18px] w-[18px]" />
          <span>Reply by email</span>
          <IconChevronDown
            className={cn(
              "h-4 w-4 text-[#62645F] transition-transform duration-[180ms] motion-reduce:transition-none",
              composerOpen && "rotate-180 text-[#103F38]",
            )}
          />
        </button>

        {composerOpen && (
          <div
            id={`composer-${message.id}`}
            className="mb-4 mt-2 rounded-[12px] border border-[#DEDAD4] bg-[#FCFAF7] p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[#103F38]">
                  <IconReply className="h-[18px] w-[18px]" />
                  <h3 className="font-serif text-[19px] font-medium text-[#171917]">Reply to client</h3>
                </div>
                <p className="mt-1 text-[13px] text-[#62645F] [overflow-wrap:anywhere]">
                  To: <span className="font-medium text-[#454945]">{message.email}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>Re: {message.topic}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelComposer}
                aria-label="Close reply composer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-[#62645F] transition-colors hover:bg-[#EAE6DF] hover:text-[#171917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38]/30"
              >
                <IconX className="h-[16px] w-[16px]" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSendReply(message.id);
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label
                  htmlFor={`reply-body-${message.id}`}
                  className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.12em] text-[#62645F]"
                >
                  Your reply
                </label>
                <textarea
                  id={`reply-body-${message.id}`}
                  value={draft}
                  onChange={(e) => onDraftChange(message.id, e.target.value)}
                  rows={5}
                  maxLength={5000}
                  required
                  placeholder="Write your response to the client..."
                  className="box-border min-h-[140px] w-full resize-y rounded-[10px] border border-[#D7D2CC] bg-[#FCFAF7] p-3.5 sm:p-4 text-[14.5px] leading-[1.7] text-[#171917] placeholder:text-[#777A74] transition-colors focus:border-[#103F38] focus:outline-none focus:ring-[3px] focus:ring-[#103F38]/12"
                />
                <p className="mt-1.5 text-[12px] text-[#777A74]">
                  Sent from the studio with the client&apos;s original message quoted below. Replies go to your studio inbox.
                </p>
              </div>

              {replyError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[10px] border border-[#E4C8C1] bg-[#FAF0EC] px-3.5 py-2.5 text-[13px] text-[#A33D36]"
                >
                  <IconCircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{replyError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                <button
                  type="button"
                  disabled={sendingReply}
                  onClick={handleCancelComposer}
                  className="inline-flex h-[44px] items-center justify-center rounded-[8px] border border-[#D7D2CC] bg-transparent px-[18px] text-[13px] font-medium text-[#454945] transition-colors duration-[180ms] hover:border-[#103F38] hover:bg-[#E9EDE6] hover:text-[#103F38] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingReply || !draft.trim()}
                  className="inline-flex h-[44px] items-center justify-center gap-2 rounded-[8px] bg-[#103F38] px-5 text-[14px] font-semibold text-white transition-colors duration-[180ms] hover:bg-[#185349] active:bg-[#0B302A] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <IconSend className="h-[17px] w-[17px]" />
                  <span>{sendingReply ? "Sending..." : "Send reply"}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}

/* ---------- Loading Skeleton ---------- */

function MessagesSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading messages" aria-busy="true">
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className="rounded-[14px] border border-[#DEDAD4] bg-[#FAF7F3] p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-6 w-14 rounded-full bg-[#EAE6DF]" />
              <div className="space-y-2">
                <div className="h-5 w-44 rounded bg-[#EAE6DF]" />
                <div className="h-3.5 w-64 rounded bg-[#EAE6DF]/80" />
              </div>
            </div>
            <div className="h-10 w-28 rounded-[8px] bg-[#EAE6DF]" />
          </div>
          <div className="mt-5 space-y-2">
            <div className="h-4 w-full rounded bg-[#EAE6DF]/70" />
            <div className="h-4 w-3/4 rounded bg-[#EAE6DF]/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Main Correspondence View ---------- */

export function AdminMessagesView({
  initialMessages,
  initialFilter = "all",
  initialOpenId = "",
  initialLoadError = false,
}: {
  initialMessages: SerializedMessage[];
  initialFilter?: FilterKey;
  initialOpenId?: string;
  initialLoadError?: boolean;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<SerializedMessage[]>(initialMessages);
  const [filter, setFilter] = useState<FilterKey>(initialFilter);
  const [loadError, setLoadError] = useState(initialLoadError);
  const [retrying, setRetrying] = useState(false);

  const [openComposers, setOpenComposers] = useState<Record<string, boolean>>(() =>
    initialOpenId ? { [initialOpenId]: true } : {},
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [replyErrors, setReplyErrors] = useState<Record<string, string | null>>({});
  const [sendingIds, setSendingIds] = useState<Record<string, boolean>>({});
  const [statusBusyIds, setStatusBusyIds] = useState<Record<string, boolean>>({});
  const [markingAll, setMarkingAll] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const totalCount = messages.length;
  const unreadCount = useMemo(() => messages.filter((m) => !m.readAt).length, [messages]);
  const readCount = totalCount - unreadCount;

  const visibleMessages = useMemo(() => {
    if (filter === "unread") return messages.filter((m) => !m.readAt);
    if (filter === "read") return messages.filter((m) => Boolean(m.readAt));
    return messages;
  }, [messages, filter]);

  const handleFilterChange = useCallback((next: FilterKey) => {
    setFilter(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "all") url.searchParams.delete("filter");
      else url.searchParams.set("filter", next);
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  const handleRetryLoad = async () => {
    if (retrying) return;
    setRetrying(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/messages", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setRetrying(false);
    }
  };

  const handleToggleRead = async (id: string, nextRead: boolean) => {
    if (statusBusyIds[id]) return;
    setStatusBusyIds((prev) => ({ ...prev, [id]: true }));
    setNotice(null);
    try {
      const res = await fetch("/api/admin/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setRead", id, read: nextRead }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Unable to update message status.");
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, readAt: data.readAt ?? null } : m)),
      );
      setNotice({
        tone: "success",
        text: nextRead ? "Message marked as read." : "Message marked as unread.",
      });
      router.refresh();
    } catch {
      setNotice({ tone: "error", text: "Unable to update message status." });
    } finally {
      setStatusBusyIds((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "markAllRead" }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Unable to update messages.");
      }
      const stamp: string = data.readAt || new Date().toISOString();
      setMessages((prev) => prev.map((m) => (m.readAt ? m : { ...m, readAt: stamp })));
      setNotice({ tone: "success", text: "All messages marked as read." });
      router.refresh();
    } catch {
      setNotice({ tone: "error", text: "Unable to mark all messages as read." });
    } finally {
      setMarkingAll(false);
    }
  };

  const handleSendReply = async (id: string) => {
    if (sendingIds[id]) return;
    const text = (drafts[id] || "").trim();
    if (!text) {
      setReplyErrors((prev) => ({ ...prev, [id]: "Write a reply before sending." }));
      return;
    }

    setSendingIds((prev) => ({ ...prev, [id]: true }));
    setReplyErrors((prev) => ({ ...prev, [id]: null }));
    setNotice(null);

    try {
      const res = await fetch("/api/admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, body: text }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || !data?.reply) {
        throw new Error(data?.error || "Unable to send your reply. Please try again.");
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                readAt: m.readAt || data.readAt || new Date().toISOString(),
                replies: [...m.replies, data.reply as SerializedReply],
              }
            : m,
        ),
      );
      setDrafts((prev) => ({ ...prev, [id]: "" }));
      setOpenComposers((prev) => ({ ...prev, [id]: false }));
      setNotice({
        tone: "success",
        text: data.delivered
          ? "Reply sent successfully."
          : "Reply saved to the studio outbox (SMTP email not configured).",
      });
      router.refresh();
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Unable to send your reply. Please try again.";
      setReplyErrors((prev) => ({ ...prev, [id]: msg }));
      setNotice({ tone: "error", text: "Unable to send your reply." });
    } finally {
      setSendingIds((prev) => ({ ...prev, [id]: false }));
    }
  };

  const tabs: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: "all", label: "All", count: totalCount },
    { key: "unread", label: "Unread", count: unreadCount },
    { key: "read", label: "Read", count: readCount },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] box-border">
      {/* 1. Editorial Page Header */}
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#103F38]">
              Client correspondence
            </p>
            <span className="hidden h-px w-10 bg-[#DEDAD4] sm:inline-block" aria-hidden="true" />
          </div>
          <h1 className="mt-3 mb-3 font-serif text-[36px] sm:text-[42px] lg:text-[56px] font-medium leading-[1.1] tracking-[-0.02em] text-[#171917]">
            Messages
          </h1>
          <p className="max-w-[720px] text-[14px] sm:text-[15px] leading-[1.7] text-[#62645F]">
            Enquiries sent through the contact form and artwork pages. Reply here and the email goes to the sender from the studio.
          </p>
        </div>

        {/* 2. Mark all as read primary button */}
        {!loadError && unreadCount > 0 && (
          <div className="shrink-0">
            <button
              type="button"
              disabled={markingAll}
              onClick={handleMarkAllRead}
              className="inline-flex h-[46px] sm:h-[48px] w-full sm:w-auto min-w-[180px] items-center justify-center gap-2 rounded-[8px] border border-transparent bg-[#103F38] px-5 text-[13.5px] font-semibold text-white transition-colors duration-[180ms] hover:bg-[#185349] active:bg-[#0B302A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38]/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <IconCheckCheck className="h-[18px] w-[18px]" />
              <span>{markingAll ? "Updating..." : `Mark all as read (${unreadCount})`}</span>
            </button>
          </div>
        )}
      </header>

      {/* Header Divider */}
      <div className="mt-7 mb-5 h-px w-full bg-[#DEDAD4]" aria-hidden="true" />

      {/* 3. Message Filter Tabs */}
      {!loadError && (
        <nav aria-label="Filter messages" className="mb-6 flex w-full items-center gap-4 sm:gap-7 border-b border-[#DEDAD4]">
          <div role="tablist" className="flex items-center gap-4 sm:gap-7">
            {tabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => handleFilterChange(tab.key)}
                  className={cn(
                    "relative -mb-px inline-flex min-h-[48px] items-center gap-2 border-b-2 px-2.5 sm:px-3 text-[14px] transition-colors duration-[180ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38]/30",
                    active
                      ? "border-[#103F38] font-semibold text-[#103F38]"
                      : "border-transparent font-normal text-[#62645F] hover:text-[#103F38]",
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[6px] px-1.5 text-[11px] font-semibold tabular-nums",
                      active ? "bg-[#103F38] text-white" : "bg-[#EAE6DF] text-[#62645F]",
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Feedback Notification */}
      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          aria-live="polite"
          className={cn(
            "mb-5 flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3.5 text-[13.5px] shadow-[0_3px_12px_rgba(36,30,23,0.035)]",
            notice.tone === "error"
              ? "border-[#E4C8C1] bg-[#FAF0EC] text-[#A33D36]"
              : "border-[#DEDAD4] bg-[#FAF7F3] text-[#103F38]",
          )}
        >
          <div className="flex items-center gap-2.5">
            {notice.tone === "error" ? (
              <IconCircleAlert className="h-5 w-5 shrink-0" />
            ) : (
              <IconCircleCheck className="h-5 w-5 shrink-0" />
            )}
            <span className="font-medium">{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[#62645F] transition-colors hover:bg-[#EAE6DF] hover:text-[#171917]"
          >
            <IconX className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 4. Body: Error / Loading / Empty / Message Cards */}
      {retrying ? (
        <MessagesSkeleton />
      ) : loadError ? (
        <section
          role="alert"
          className="flex min-h-[300px] flex-col items-center justify-center rounded-[14px] border border-[#E4C8C1] bg-[#FAF7F3] p-8 sm:p-12 text-center"
        >
          <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#FAF0EC] text-[#A33D36]">
            <IconCircleAlert className="h-8 w-8" />
          </div>
          <h2 className="mt-5 font-serif text-[26px] sm:text-[30px] font-medium text-[#171917]">
            Unable to load messages
          </h2>
          <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#62645F]">
            Please try again to access your client correspondence.
          </p>
          <button
            type="button"
            onClick={handleRetryLoad}
            className="mt-6 inline-flex h-[46px] items-center gap-2 rounded-[8px] bg-[#103F38] px-5 text-[14px] font-semibold text-white transition-colors duration-[180ms] hover:bg-[#185349]"
          >
            <IconRefreshCw className="h-4 w-4" />
            <span>Try again</span>
          </button>
        </section>
      ) : totalCount === 0 ? (
        <section className="flex min-h-[300px] flex-col items-center justify-center rounded-[14px] border border-[#DEDAD4] bg-[#FAF7F3] p-8 sm:p-12 text-center">
          <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E9EDE6] text-[#103F38]">
            <IconInbox className="h-8 w-8" />
          </div>
          <h2 className="mt-5 font-serif text-[26px] sm:text-[30px] font-medium text-[#171917]">
            Your inbox is empty
          </h2>
          <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#62645F]">
            New enquiries submitted through the website will appear here.
          </p>
        </section>
      ) : visibleMessages.length === 0 ? (
        <section className="flex min-h-[280px] flex-col items-center justify-center rounded-[14px] border border-[#DEDAD4] bg-[#FAF7F3] p-8 sm:p-12 text-center">
          <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E9EDE6] text-[#103F38]">
            {filter === "unread" ? (
              <IconMailCheck className="h-8 w-8" />
            ) : (
              <IconMailOpen className="h-8 w-8" />
            )}
          </div>
          <h2 className="mt-5 font-serif text-[26px] sm:text-[30px] font-medium text-[#171917]">
            {filter === "unread" ? "You're all caught up" : "No read messages yet"}
          </h2>
          <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#62645F]">
            {filter === "unread"
              ? "There are no unread messages at the moment."
              : "Messages you mark as read will appear here."}
          </p>
          <button
            type="button"
            onClick={() => handleFilterChange("all")}
            className="mt-6 inline-flex h-[42px] items-center justify-center rounded-[8px] border border-[#D7D2CC] bg-transparent px-5 text-[13.5px] font-medium text-[#454945] transition-colors duration-[180ms] hover:border-[#103F38] hover:bg-[#E9EDE6] hover:text-[#103F38]"
          >
            View all messages
          </button>
        </section>
      ) : (
        <div className="flex w-full flex-col items-stretch gap-3 sm:gap-4">
          {visibleMessages.map((message) => (
            <AdminMessageCard
              key={message.id}
              message={message}
              composerOpen={Boolean(openComposers[message.id])}
              draft={drafts[message.id] ?? ""}
              statusBusy={Boolean(statusBusyIds[message.id])}
              sendingReply={Boolean(sendingIds[message.id])}
              replyError={replyErrors[message.id] ?? null}
              onToggleRead={handleToggleRead}
              onToggleComposer={(id, nextOpen) =>
                setOpenComposers((prev) => ({ ...prev, [id]: nextOpen }))
              }
              onDraftChange={(id, value) => {
                setDrafts((prev) => ({ ...prev, [id]: value }));
                if (replyErrors[id]) setReplyErrors((prev) => ({ ...prev, [id]: null }));
              }}
              onSendReply={handleSendReply}
            />
          ))}
        </div>
      )}
    </div>
  );
}
