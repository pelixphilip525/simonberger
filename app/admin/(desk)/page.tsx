import Link from "next/link";
import { prisma } from "@/lib/db";
import { getDeskCounts } from "@/lib/admin-counts";
import { cn, formatWhen } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, StatCard, btnRow, callChannelLabel } from "@/components/admin/ui";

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
  const todayLabel = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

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

  // Only studio-setup items that are not already covered by the metric cards / alert bar.
  const setupNotes: { text: string; href: string }[] = [];
  if (counts.activeWallets === 0) {
    setupNotes.push({
      text: "No active receiving wallet. Crypto payments cannot be taken yet.",
      href: "/admin/wallets",
    });
  }
  if (counts.unpricedWorks > 0) {
    setupNotes.push({
      text: `${plural(counts.unpricedWorks, "published work", "published works")} without a listed price`,
      href: "/admin/products",
    });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description={`Today is ${todayLabel}. Review new correspondence and upcoming consultations first.`}
      />

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Key figures">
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
          attention={counts.ordersAwaitingPayment > 0}
        />
      </section>

      {setupNotes.length > 0 && (
        <Panel title="Studio notes" padded={false}>
          <ul className="divide-y divide-line">
            {setupNotes.map((item) => (
              <li key={`${item.href}-${item.text}`}>
                <Link
                  href={item.href}
                  prefetch={false}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm text-stone transition hover:bg-ivory/60 hover:text-teal"
                >
                  <span>{item.text}</span>
                  <span className="shrink-0 text-xs text-teal">Open →</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <Panel
          title="Recent messages"
          action={
            <Link href="/admin/messages" prefetch={false} className="text-sm text-teal hover:underline">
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
                <li
                  key={message.id}
                  className="flex min-w-0 items-center justify-between gap-3 px-5 py-4 transition hover:bg-ivory/60"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className={cn(
                        "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                        message.readAt ? "bg-transparent" : "bg-teal",
                      )}
                      aria-label={message.readAt ? undefined : "Unread"}
                    />
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate text-sm", !message.readAt && "font-medium")}>
                        {message.name}
                        <span className="font-normal text-stone"> · {message.topic}</span>
                      </p>
                      <p className="mt-0.5 truncate text-xs leading-relaxed text-stone">
                        {message.message}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden text-xs text-stone sm:inline">{formatWhen(message.createdAt)}</span>
                    <Link href={`/admin/messages?open=${message.id}#message-${message.id}`} prefetch={false} className={btnRow}>
                      Open →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Upcoming calls"
          action={
            <Link href="/admin/calls" prefetch={false} className="text-sm text-teal hover:underline">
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
                <li
                  key={call.id}
                  className="flex min-w-0 items-center justify-between gap-4 px-5 py-4 transition hover:bg-ivory/60"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{call.name}</p>
                    <p className="mt-0.5 truncate text-xs text-stone">
                      {call.preferredDate} at {call.preferredTime} · {callChannelLabel(call.channel)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <Pill tone={call.status === "CONFIRMED" ? "teal" : "attention"} className="shrink-0">
                      {call.status === "CONFIRMED" ? "Confirmed" : "Requested"}
                    </Pill>
                    <Link href="/admin/calls" prefetch={false} className={btnRow}>
                      Open →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
