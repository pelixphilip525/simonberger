import Link from "next/link";
import { prisma } from "@/lib/db";
import { getDeskCounts, type DeskCounts } from "@/lib/admin-counts";
import { cn, formatWhen } from "@/lib/utils";
import { callChannelLabel } from "@/components/admin/ui";
import { DashboardAttentionBanner } from "@/components/admin/dashboard-attention-banner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Studio desk" };

type UpcomingCall = {
  id: string;
  name: string;
  preferredDate: string;
  preferredTime: string;
  timezone: string;
  channel: string;
  status: string;
};

type RecentMessage = {
  id: string;
  name: string;
  topic: string;
  message: string;
  readAt: Date | null;
  createdAt: Date;
};

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function getInitials(name: string): string | null {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => /[a-zA-Z0-9]/.test(p));
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const MONTH_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function parseDateTile(isoDate: string): { month: string; day: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return { month: "—", day: "—" };
  const monthIdx = Number(match[2]) - 1;
  const dayNum = Number(match[3]);
  return {
    month: MONTH_SHORT[monthIdx] ?? "—",
    day: Number.isFinite(dayNum) ? String(dayNum) : "—",
  };
}

/* ---------- Lucide-style outline icons (1.5px stroke) ---------- */

function IconMail({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function IconPhone({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function IconLayers({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
      <path d="m22 12.5-8.97 4.08a2 2 0 0 1-1.66 0L2 12.5" />
      <path d="m22 17.5-8.97 4.08a2 2 0 0 1-1.66 0L2 17.5" />
    </svg>
  );
}

function IconShoppingBag({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

function IconNotebook({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M2 6h4" />
      <path d="M2 10h4" />
      <path d="M2 14h4" />
      <path d="M2 18h4" />
      <rect width="16" height="20" x="4" y="2" rx="2" />
      <path d="M9.5 8h5" />
      <path d="M9.5 12H16" />
      <path d="M9.5 16H14" />
    </svg>
  );
}

function IconArrowRight({ className = "h-[17px] w-[17px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function IconUserRound({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="8" r="5" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </svg>
  );
}

function IconInbox({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </svg>
  );
}

function IconCalendarDays({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
      <path d="M8 14h.01" />
      <path d="M12 14h.01" />
      <path d="M16 14h.01" />
      <path d="M8 18h.01" />
      <path d="M12 18h.01" />
      <path d="M16 18h.01" />
    </svg>
  );
}

function IconCircleAlert({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  );
}

/* ---------- Shared Metric Card ---------- */

function DashboardMetricCard({
  label,
  value,
  description,
  href,
  icon,
  highlighted,
}: {
  label: string;
  value: number;
  description: string;
  href: string;
  icon: React.ReactNode;
  highlighted: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn(
        "group flex w-full items-start gap-3.5 rounded-[12px] sm:rounded-[14px] border p-4 sm:p-5 shadow-[0_3px_12px_rgba(36,30,23,0.025)] transition-colors duration-[180ms] ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38] focus-visible:ring-offset-2",
        highlighted
          ? "border-[#103F38] bg-[#F0F3EA]"
          : "border-[#DEDAD4] bg-[#FAF7F3] hover:border-[#103F38] hover:bg-[#F0F3EA]",
      )}
    >
      <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#E5EBDF] text-[#103F38] transition-colors duration-[180ms] group-hover:bg-[#DCE5D6]">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-[11px] font-semibold uppercase tracking-[0.11em] leading-[1.35]",
            highlighted ? "text-[#103F38]" : "text-[#171917]",
          )}
        >
          {label}
        </p>
        <p className="mt-1.5 font-serif text-[34px] sm:text-[40px] font-medium leading-[1.08] text-[#171917] tabular-nums">
          {value}
        </p>
        <p
          className={cn(
            "mt-1.5 inline-flex items-center gap-2 text-[13px] leading-[1.4]",
            highlighted ? "font-medium text-[#103F38]" : "text-[#62645F] group-hover:text-[#103F38]",
          )}
        >
          <span className="truncate">{description}</span>
          <IconArrowRight className="h-[15px] w-[15px] shrink-0 transition-transform duration-[180ms] group-hover:translate-x-[3px] motion-reduce:transform-none" />
        </p>
      </div>
    </Link>
  );
}

/* ---------- Page ---------- */

export default async function AdminHome() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const todayLabel = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  let counts: DeskCounts | null = null;
  let totalMessages = 0;
  let recentMessages: RecentMessage[] = [];
  let upcomingCalls: UpcomingCall[] = [];
  let loadFailed = false;

  try {
    const [fetchedCounts, msgCount, recent, calls] = await Promise.all([
      getDeskCounts(),
      prisma.contactMessage.count(),
      prisma.contactMessage.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, name: true, topic: true, message: true, readAt: true, createdAt: true },
      }),
      prisma.$queryRaw<UpcomingCall[]>`
        SELECT c."id", c."name", c."preferredDate", c."preferredTime", c."timezone", c."channel", c."status"
        FROM "CallSchedule" c
        WHERE c."status" IN ('REQUESTED', 'CONFIRMED') AND c."preferredDate" >= ${today}
        ORDER BY c."preferredDate" ASC, c."preferredTime" ASC
        LIMIT 5
      `,
    ]);
    counts = fetchedCounts;
    totalMessages = msgCount;
    recentMessages = recent;
    upcomingCalls = calls;
  } catch (error) {
    console.error("Failed to load admin dashboard:", error);
    loadFailed = true;
  }

  if (loadFailed || !counts) {
    return (
      <div className="mx-auto w-full max-w-[1440px] space-y-6">
        <header>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#103F38]">Overview</p>
          <h1 className="mt-3 font-serif text-[36px] sm:text-[48px] lg:text-[60px] font-medium leading-[1.1] tracking-[-0.025em] text-[#171917]">
            Dashboard
          </h1>
          <p className="mt-2 text-[14.5px] sm:text-[15.5px] leading-[1.6] text-[#62645F]">
            {todayLabel} · A clear view of your studio&apos;s daily activity.
          </p>
        </header>

        <section
          role="alert"
          className="flex min-h-[280px] flex-col items-center justify-center rounded-[14px] border border-[#E4C8C1] bg-[#FAF7F3] p-8 sm:p-12 text-center"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FAF0EC] text-[#A33D36]">
            <IconCircleAlert />
          </div>
          <h2 className="mt-5 font-serif text-[26px] font-medium text-[#171917]">Unable to load dashboard</h2>
          <p className="mt-2 max-w-md text-[14px] text-[#62645F]">
            Please try again to view your studio&apos;s latest activity.
          </p>
          <Link
            href="/admin"
            className="mt-6 inline-flex h-[44px] items-center gap-2 rounded-[10px] bg-[#103F38] px-5 text-[14px] font-semibold text-white transition-colors duration-[180ms] hover:bg-[#185349]"
          >
            Try again
          </Link>
        </section>
      </div>
    );
  }

  // Studio notes: compact operational notes not covered by the 4 metric cards.
  const setupNotes: Array<{ text: string; actionLabel: string; href: string }> = [];
  if (counts.unpricedWorks > 0) {
    setupNotes.push({
      text: `${plural(counts.unpricedWorks, "published work", "published works")} without a listed price`,
      actionLabel: "Review works",
      href: "/admin/products",
    });
  }
  if (counts.activeWallets === 0) {
    setupNotes.push({
      text: "No active deposit option. Customers cannot top up with crypto yet.",
      actionLabel: "Configure wallets",
      href: "/admin/wallets",
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 box-border">
      {/* 1. Editorial Page Header */}
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#103F38]">Overview</p>
        <h1 className="mt-2 font-serif text-[34px] sm:text-[44px] lg:text-[52px] font-medium leading-[1.1] tracking-[-0.025em] text-[#171917]">
          Dashboard
        </h1>
        <p className="mt-1.5 text-[14px] sm:text-[15px] leading-[1.55] text-[#62645F]">
          {todayLabel} · A clear view of your studio&apos;s daily activity.
        </p>
      </header>

      {/* 2. Needs Your Attention Banner */}
      <DashboardAttentionBanner counts={counts} />

      {/* 3. Four Operational Metric Cards */}
      <section aria-label="Operational metrics" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4">
        <DashboardMetricCard
          label="Unread messages"
          value={counts.unreadMessages}
          description={`${totalMessages} total ${totalMessages === 1 ? "message" : "messages"}`}
          href={counts.unreadMessages > 0 ? "/admin/messages?filter=unread" : "/admin/messages"}
          icon={<IconMail className="h-6 w-6 sm:h-7 sm:w-7" />}
          highlighted={counts.unreadMessages > 0}
        />
        <DashboardMetricCard
          label="Call requests"
          value={counts.callRequests}
          description="Awaiting confirmation"
          href="/admin/calls?status=REQUESTED"
          icon={<IconPhone className="h-6 w-6 sm:h-7 sm:w-7" />}
          highlighted={counts.callRequests > 0}
        />
        <DashboardMetricCard
          label="New commissions"
          value={counts.newCommissions}
          description={counts.newCommissions > 0 ? "Review requests" : "No new requests"}
          href="/admin/commissions"
          icon={<IconLayers className="h-6 w-6 sm:h-7 sm:w-7" />}
          highlighted={counts.newCommissions > 0}
        />
        <DashboardMetricCard
          label="Orders to pay"
          value={counts.ordersAwaitingPayment}
          description={counts.ordersAwaitingPayment > 0 ? "Awaiting payment" : "No outstanding payments"}
          href="/admin/orders"
          icon={<IconShoppingBag className="h-6 w-6 sm:h-7 sm:w-7" />}
          highlighted={counts.ordersAwaitingPayment > 0}
        />
      </section>

      {/* 4. Studio Notes Panel */}
      {setupNotes.length > 0 && (
        <section
          aria-label="Studio notes"
          className="rounded-[14px] border border-[#DEDAD4] bg-[#FAF7F3] px-5 py-4 sm:px-6"
        >
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#E9EDE3] text-[#103F38]">
                <IconNotebook className="h-6 w-6" />
              </div>
              <span className="hidden sm:inline-block h-10 w-px shrink-0 bg-[#DEDAD4]" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="font-serif text-[22px] sm:text-[24px] font-medium leading-[1.2] text-[#171917]">
                  Studio notes
                </h2>
                <div className="mt-0.5 space-y-0.5 text-[13.5px] sm:text-[14px] text-[#62645F]">
                  {setupNotes.map((note) => (
                    <p key={note.text}>{note.text}</p>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {setupNotes.map((note) => (
                <Link
                  key={note.href}
                  href={note.href}
                  prefetch={false}
                  className="group inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-[10px] border border-[#103F38] bg-transparent px-5 text-[14px] font-semibold text-[#103F38] transition-colors duration-[180ms] hover:bg-[#E9EDE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#103F38] focus-visible:ring-offset-2"
                >
                  <span>{note.actionLabel}</span>
                  <IconArrowRight className="h-[17px] w-[17px] transition-transform duration-[180ms] group-hover:translate-x-[3px] motion-reduce:transform-none" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Lower Two-Column Panels: Recent Messages & Upcoming Calls */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-2">
        {/* Recent Messages */}
        <section className="flex min-w-0 flex-col rounded-[14px] sm:rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#DEDAD4] pb-3.5">
            <h2 className="font-serif text-[22px] sm:text-[26px] font-medium leading-[1.2] text-[#171917]">
              Recent messages
            </h2>
            <Link
              href="/admin/messages"
              prefetch={false}
              className="group inline-flex min-h-[36px] items-center gap-2 text-[13.5px] font-semibold text-[#103F38] transition-colors duration-150 hover:text-[#185349]"
            >
              <span>View all</span>
              <IconArrowRight className="h-[16px] w-[16px] transition-transform duration-[180ms] group-hover:translate-x-[3px] motion-reduce:transform-none" />
            </Link>
          </div>

          {recentMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-7 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E5EBDF] text-[#103F38]">
                <IconInbox className="h-5 w-5" />
              </div>
              <p className="mt-3 font-serif text-[19px] font-medium text-[#171917]">No recent messages</p>
              <p className="mt-1 text-[13px] text-[#62645F]">New client enquiries will appear here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#DEDAD4]">
              {recentMessages.map((message) => {
                const initials = getInitials(message.name);
                const isUnread = !message.readAt;
                return (
                  <li
                    key={message.id}
                    className="flex min-w-0 flex-wrap sm:flex-nowrap items-center gap-3 py-3.5 first:pt-3.5 last:pb-1"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5E9DD] text-[12px] font-semibold text-[#103F38]"
                      aria-hidden="true"
                    >
                      {initials ?? <IconUserRound className="h-4 w-4" />}
                    </div>

                    <span className="hidden sm:inline-block h-9 w-px shrink-0 bg-[#DEDAD4]" aria-hidden="true" />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[14px] leading-[1.35]">
                        {isUnread && (
                          <span
                            className="inline-block h-[7px] w-[7px] shrink-0 rounded-full bg-[#103F38]"
                            aria-label="Unread message"
                            title="Unread"
                          />
                        )}
                        <span className="font-semibold text-[#171917]">{message.name}</span>
                        <span className="text-[#62645F]" aria-hidden="true">·</span>
                        <span className="text-[13.5px] text-[#454945] truncate">{message.topic}</span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-[13px] leading-[1.5] text-[#62645F]">
                        {message.message}
                      </p>
                    </div>

                    <div className="flex w-full sm:w-auto shrink-0 items-center justify-between sm:justify-end gap-4 pl-[52px] sm:pl-0">
                      <time
                        dateTime={message.createdAt.toISOString()}
                        className="whitespace-nowrap text-[12px] text-[#62645F]"
                      >
                        {formatWhen(message.createdAt)}
                      </time>
                      <Link
                        href={`/admin/messages?open=${message.id}#message-${message.id}`}
                        prefetch={false}
                        className="group inline-flex min-h-[44px] items-center gap-1.5 text-[13.5px] font-semibold text-[#103F38] transition-colors duration-150 hover:text-[#185349]"
                      >
                        <span>Open</span>
                        <IconArrowRight className="h-[16px] w-[16px] transition-transform duration-[180ms] group-hover:translate-x-[3px] motion-reduce:transform-none" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Upcoming Calls */}
        <section className="flex min-w-0 flex-col rounded-[14px] sm:rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#DEDAD4] pb-3.5">
            <h2 className="font-serif text-[22px] sm:text-[26px] font-medium leading-[1.2] text-[#171917]">
              Upcoming calls
            </h2>
            <Link
              href="/admin/calls"
              prefetch={false}
              className="group inline-flex min-h-[36px] items-center gap-2 text-[13.5px] font-semibold text-[#103F38] transition-colors duration-150 hover:text-[#185349]"
            >
              <span>View all</span>
              <IconArrowRight className="h-[16px] w-[16px] transition-transform duration-[180ms] group-hover:translate-x-[3px] motion-reduce:transform-none" />
            </Link>
          </div>

          {upcomingCalls.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-7 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E5EBDF] text-[#103F38]">
                <IconCalendarDays className="h-5 w-5" />
              </div>
              <p className="mt-3 font-serif text-[19px] font-medium text-[#171917]">No upcoming calls</p>
              <p className="mt-1 text-[13px] text-[#62645F]">Confirmed consultations will appear here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#DEDAD4]">
              {upcomingCalls.map((call) => {
                const tile = parseDateTile(call.preferredDate);
                const isConfirmed = call.status === "CONFIRMED";
                return (
                  <li
                    key={call.id}
                    className="flex min-w-0 flex-wrap sm:flex-nowrap items-center gap-3 py-3.5 first:pt-3.5 last:pb-1"
                  >
                    <div
                      className="flex h-[64px] w-[60px] shrink-0 flex-col items-center justify-center rounded-[12px] bg-[#E9EDE3]"
                      aria-hidden="true"
                    >
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#103F38]">
                        {tile.month}
                      </span>
                      <span className="mt-0.5 font-serif text-[28px] font-semibold leading-none text-[#171917]">
                        {tile.day}
                      </span>
                    </div>

                    <span className="hidden sm:inline-block h-11 w-px shrink-0 bg-[#DEDAD4]" aria-hidden="true" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14.5px] font-semibold text-[#171917]">{call.name}</p>
                      <p className="mt-1 text-[13px] leading-[1.45] text-[#62645F]">
                        {call.preferredDate} at {call.preferredTime} · {callChannelLabel(call.channel)}
                      </p>
                    </div>

                    <div className="flex w-full sm:w-auto shrink-0 items-center justify-between sm:justify-end gap-3.5 pl-[72px] sm:pl-0">
                      <span
                        className={cn(
                          "inline-flex min-h-[26px] items-center rounded-full px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em]",
                          isConfirmed
                            ? "bg-[#DFE9D8] text-[#245B36]"
                            : "bg-[#F2E9D8] text-[#806331]",
                        )}
                      >
                        {isConfirmed ? "CONFIRMED" : "PENDING"}
                      </span>

                      <Link
                        href="/admin/calls"
                        prefetch={false}
                        className="group inline-flex min-h-[44px] items-center gap-1.5 text-[13.5px] font-semibold text-[#103F38] transition-colors duration-150 hover:text-[#185349]"
                      >
                        <span>Open</span>
                        <IconArrowRight className="h-[16px] w-[16px] transition-transform duration-[180ms] group-hover:translate-x-[3px] motion-reduce:transform-none" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
