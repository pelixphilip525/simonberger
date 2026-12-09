import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { markAllMessagesRead, replyToMessage, setMessageRead } from "@/app/admin/actions";
import { cn, formatWhen } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, Tabs, btnPrimary, btnSecondary } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Messages" };

type ReplyRow = {
  id: string;
  messageId: string;
  body: string;
  sentTo: string;
  delivered: boolean;
  createdAt: Date;
};

const NOTICES: Record<string, { className: string; text: string }> = {
  sent: {
    className: "border-emerald-300 bg-emerald-50 text-emerald-900",
    text: "Reply sent by email. It is saved under the message.",
  },
  saved: {
    className: "border-amber-300 bg-amber-50 text-amber-900",
    text: "Reply saved, but email is not configured, so it was written to data/outbox instead. Set SMTP in .env to deliver it.",
  },
  failed: {
    className: "border-red-300 bg-red-50 text-red-900",
    text: "The reply could not be sent. Check the SMTP settings in .env and try again. Nothing was saved.",
  },
  empty: {
    className: "border-red-300 bg-red-50 text-red-900",
    text: "Write a reply before sending.",
  },
};

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; notice?: string; open?: string }>;
}) {
  const params = await searchParams;
  const filter = params.filter === "unread" || params.filter === "read" ? params.filter : "all";
  const notice = params.notice ? NOTICES[params.notice] : undefined;
  const openId = params.open ?? "";
  const where =
    filter === "unread" ? { readAt: null } : filter === "read" ? { readAt: { not: null } } : {};

  const [messages, total, unread] = await Promise.all([
    prisma.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.contactMessage.count(),
    prisma.contactMessage.count({ where: { readAt: null } }),
  ]);

  // Raw SQL: MessageReply is newer than the generated Prisma client (see schema.prisma).
  const messageIds = messages.map((message) => message.id);
  const replies = messageIds.length
    ? await prisma.$queryRaw<ReplyRow[]>`
        SELECT "id", "messageId", "body", "sentTo", "delivered", "createdAt"
        FROM "MessageReply"
        WHERE "messageId" IN (${Prisma.join(messageIds)})
        ORDER BY "createdAt" ASC
      `
    : [];
  const repliesByMessage = new Map<string, ReplyRow[]>();
  for (const reply of replies) {
    repliesByMessage.set(reply.messageId, [...(repliesByMessage.get(reply.messageId) ?? []), reply]);
  }

  const productIds = [...new Set(messages.map((m) => m.productId).filter((id): id is string => Boolean(id)))];
  const products = productIds.length
    ? await prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, title: true, slug: true } })
    : [];
  const productById = new Map(products.map((product) => [product.id, product]));

  const tabs = [
    { label: "All", href: "/admin/messages", count: total, active: filter === "all" },
    { label: "Unread", href: "/admin/messages?filter=unread", count: unread, active: filter === "unread" },
    { label: "Read", href: "/admin/messages?filter=read", count: total - unread, active: filter === "read" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Client correspondence"
        title="Messages"
        description="Enquiries sent through the contact form and artwork pages. Reply here and the email goes to the sender from the studio."
        actions={
          unread > 0 ? (
            <form action={markAllMessagesRead}>
              <button type="submit" className={btnPrimary}>
                Mark all as read ({unread})
              </button>
            </form>
          ) : null
        }
      />

      {notice && (
        <div role="status" className={cn("border px-4 py-3 text-sm", notice.className)}>
          {notice.text}
        </div>
      )}

      <Tabs items={tabs} />

      {messages.length === 0 ? (
        <Panel>
          <EmptyState
            title={filter === "unread" ? "No unread messages" : filter === "read" ? "No read messages" : "No messages yet"}
            text="New enquiries will appear here."
          />
        </Panel>
      ) : (
        <ul className="space-y-4">
          {messages.map((message) => {
            const product = message.productId ? productById.get(message.productId) : undefined;
            const isUnread = !message.readAt;
            const messageReplies = repliesByMessage.get(message.id) ?? [];
            return (
              <li
                key={message.id}
                id={`message-${message.id}`}
                className={cn("scroll-mt-24 border border-line bg-card p-5", isUnread && "border-l-4 border-l-amber-500")}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {isUnread && <Pill tone="attention">New</Pill>}
                      <p className={cn("text-base", isUnread ? "font-semibold" : "font-medium")}>{message.name}</p>
                      <a href={`mailto:${message.email}`} className="text-sm text-teal hover:underline">
                        {message.email}
                      </a>
                    </div>
                    <p className="mt-1 text-xs text-stone">
                      {formatWhen(message.createdAt, true)} · {message.topic}
                      {product && (
                        <>
                          {" · "}
                          <Link href={`/works/${product.slug}`} className="text-teal hover:underline">
                            {product.title}
                          </Link>
                        </>
                      )}
                    </p>
                  </div>

                  <form action={setMessageRead}>
                    <input type="hidden" name="id" value={message.id} />
                    <input type="hidden" name="read" value={isUnread ? "true" : "false"} />
                    <button type="submit" className={btnSecondary}>
                      {isUnread ? "Mark as read" : "Mark as unread"}
                    </button>
                  </form>
                </div>

                <p className="mt-4 whitespace-pre-line border-t border-line pt-4 text-sm leading-relaxed">{message.message}</p>

                {messageReplies.length > 0 && (
                  <div className="mt-4 space-y-3 border-t border-line pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone">Your replies</p>
                    {messageReplies.map((reply) => (
                      <div key={reply.id} className="bg-ivory px-4 py-3 text-sm">
                        <p className="whitespace-pre-line leading-relaxed">{reply.body}</p>
                        <p className="mt-2 text-xs text-stone">
                          Sent {formatWhen(reply.createdAt, true)} to {reply.sentTo}
                          {!reply.delivered && " · saved to data/outbox (email not configured)"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <details className="mt-4 border-t border-line pt-4" open={openId === message.id}>
                  <summary className={cn(btnSecondary, "cursor-pointer list-none")}>Reply by email</summary>
                  <form action={replyToMessage} className="mt-4 space-y-3">
                    <input type="hidden" name="id" value={message.id} />
                    <input type="hidden" name="filter" value={filter} />
                    <label className="block">
                      <span className="label">Reply to {message.name}</span>
                      <textarea
                        className="field min-h-32"
                        name="body"
                        required
                        maxLength={5000}
                        rows={5}
                        placeholder="Write your reply. It is sent from the studio, and their answer goes to the studio address."
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-stone">
                        Sent to {message.email} with your original message quoted below the reply.
                      </p>
                      <button type="submit" className={btnPrimary}>
                        Send reply
                      </button>
                    </div>
                  </form>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
