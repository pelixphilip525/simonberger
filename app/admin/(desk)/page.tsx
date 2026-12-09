import Link from "next/link";
import { prisma } from "@/lib/db";
import { getDeskCounts } from "@/lib/admin-counts";
import { cn, formatWhen } from "@/lib/utils";
import { Icon } from "@/components/icons";
import { EmptyState, PageHeader, Panel, Pill, StatCard, callChannelLabel } from "@/components/admin/ui";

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

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export default async function AdminHome() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const todayLabel = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  const [counts, totalMessages, recentMessages, upcomingCalls] = await Promise.all([
    getDeskCounts(),
    prisma.contactMessage.count(),
    prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.$queryRaw<UpcomingCall[]>`
      SELECT c."id", c."name", c."preferredDate", c."preferredTime", c."timezone", c."channel", c."status"
      FROM "CallSchedule" c
      WHERE c."status" IN ('REQUESTED', 'CONFIRMED') AND c."preferredDate" >= ${today}
      ORDER BY c."preferredDate" ASC, c."preferredTime" ASC
      LIMIT 5
    `,
  ]);

  const attention: { text: string; href: string }[] = [];
  if (counts.unreadMessages > 0) {
    attention.push({
      text: `${plural(counts.unreadMessages, "unread message", "unread messages")}`,
      href: "/admin/messages?filter=unread",
    });
  }
  if (counts.callRequests > 0) {
    attention.push({
      text: `${plural(counts.callRequests, "call request", "call requests")} waiting for confirmation`,
      href: "/admin/calls?status=REQUESTED",
    });
  }
  if (counts.newCommissions > 0) {
    attention.push({
      text: `${plural(counts.newCommissions, "new commission", "new commissions")} submitted`,
      href: "/admin/commissions",
    });
  }
  if (counts.ordersAwaitingPayment > 0) {
    attention.push({
      text: `${plural(counts.ordersAwaitingPayment, "order", "orders")} awaiting payment`,
      href: "/admin/orders",
    });
  }
  if (counts.latePayments > 0) {
    attention.push({
      text: `${plural(counts.latePayments, "late payment", "late payments")} to review`,
      href: "/admin/payments",
    });
  }
  if (counts.activeWallets === 0) {
    attention.push({
      text: "No active receiving wallet. Crypto payments cannot be taken yet.",
      href: "/admin/wallets",
    });
  }
  if (counts.unpricedWorks > 0) {
    attention.push({
      text: `${plural(counts.unpricedWorks, "published work", "published works")} without a price (on request)`,
      href: "/admin/products",
    });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description={`Today is ${todayLabel}. Start with anything listed under Needs attention.`}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Key figures">
        <StatCard
          label="Unread messages"
          value={counts.unreadMessages}
          hint={`${totalMessages} total`}
          href="/admin/messages?filter=unread"
          attention={counts.unreadMessages > 0}
        />
        <StatCard
          label="Call requests"
          value={counts.callRequests}
          hint="Awaiting confirmation"
          href="/admin/calls?status=REQUESTED"
          attention={counts.callRequests > 0}
        />
        <StatCard
          label="Orders to pay"
          value={counts.ordersAwaitingPayment}
          hint="Awaiting payment"
          href="/admin/orders"
        />
        <StatCard
          label="New commissions"
          value={counts.newCommissions}
          hint="Submitted by clients"
          href="/admin/commissions"
        />
        <StatCard label="Subscribers" value={counts.subscribers} hint="Newsletter" href="/admin/newsletter" />
      </section>

      <Panel title="Needs attention" padded={attention.length === 0}>
        {attention.length === 0 ? (
          <EmptyState title="All clear" text="Nothing needs your attention right now." />
        ) : (
          <ul className="divide-y divide-line">
            {attention.map((item) => (
              <li key={`${item.href}-${item.text}`}>
                <Link
                  href={item.href}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm transition hover:bg-ivory/60 hover:text-teal"
                >
                  <span>{item.text}</span>
                  <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-stone" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Recent messages"
          action={
            <Link href="/admin/messages" className="text-sm text-teal hover:underline">
              View all
            </Link>
          }
          padded={false}
        >
          {recentMessages.length === 0 ? (
            <EmptyState title="No messages yet" text="Enquiries from the website will appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {recentMessages.map((message) => (
                <li key={message.id}>
                  <Link href="/admin/messages" className="flex items-start gap-3 px-5 py-3.5 transition hover:bg-ivory/60">
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        message.readAt ? "bg-transparent" : "bg-amber-500",
                      )}
                      aria-label={message.readAt ? undefined : "Unread"}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-sm", !message.readAt && "font-semibold")}>
                        {message.name} · {message.topic}
                      </span>
                      <span className="block truncate text-xs text-stone">{message.message}</span>
                    </span>
                    <span className="shrink-0 text-xs text-stone">{formatWhen(message.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Upcoming calls"
          action={
            <Link href="/admin/calls" className="text-sm text-teal hover:underline">
              View all
            </Link>
          }
          padded={false}
        >
          {upcomingCalls.length === 0 ? (
            <EmptyState title="No upcoming calls" text="Requested and confirmed calls will appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {upcomingCalls.map((call) => (
                <li key={call.id}>
                  <Link href="/admin/calls" className="flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-ivory/60">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{call.name}</span>
                      <span className="block text-xs text-stone">
                        {call.preferredDate} at {call.preferredTime} ({call.timezone}) · {callChannelLabel(call.channel)}
                      </span>
                    </span>
                    <Pill tone={call.status === "CONFIRMED" ? "teal" : "attention"}>
                      {call.status === "CONFIRMED" ? "Confirmed" : "Requested"}
                    </Pill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
