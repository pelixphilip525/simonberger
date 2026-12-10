import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { markAllMessagesRead, replyToMessage, setMessageRead } from "@/app/admin/actions";
import { cn, formatWhen } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Tabs, btnPrimary, btnSecondary } from "@/components/admin/ui";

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

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; notice?: string; open?: string }>;
}) {
  const params = await searchParams;
  const filter = params.filter === "unread" || params.filter === "read" ? params.filter : "all";
  const openId = params.open ?? "";
  const where =
    filter === "unread" ? { readAt: null } : filter === "read" ? { readAt: { not: null } } : {};

  const [messages, total, unread] = await Promise.all([
    prisma.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.contactMessage.count(),
    prisma.contactMessage.count({ where: { readAt: null } }),
  ]);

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
    ? await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, title: true, slug: true },
      })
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

      <Tabs items={tabs} />

      {messages.length === 0 ? (
        <Panel>
          <EmptyState
            title={
              filter === "unread"
                ? "No unread messages"
                : filter === "read"
                  ? "No read messages"
                  : "No messages yet"
            }
            text="New enquiries will appear here."
          />
        </Panel>
      ) : (
        <ul className="space-y-3">
          {messages.map((message) => {
            const product = message.productId ? productById.get(message.productId) : undefined;
            const isUnread = !message.readAt;
            const messageReplies = repliesByMessage.get(message.id) ?? [];
            return (
              <li
                key={message.id}
                id={`message-${message.id}`}
                className={cn(
                  "scroll-mt-24 border border-line bg-card",
                  isUnread && "border-l-[3px] border-l-teal",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      {isUnread && (
                        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-teal">
                          New
                        </span>
                      )}
                      <p className={cn("text-base", isUnread ? "font-medium" : "font-normal")}>
                        {message.name}
                      </p>
                      <a href={`mailto:${message.email}`} className="text-sm text-stone hover:text-teal">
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
                    <input type="hidden" name="filter" value={filter} />
                    <input type="hidden" name="read" value={isUnread ? "true" : "false"} />
                    <button type="submit" className={`${btnSecondary} px-3 py-1.5 text-xs`}>
                      {isUnread ? "Mark as read" : "Mark as unread"}
                    </button>
                  </form>
                </div>

                <p className="mt-4 whitespace-pre-line px-5 text-sm leading-relaxed text-ink">
                  {message.message}
                </p>

                {messageReplies.length > 0 && (
                  <div className="mt-4 space-y-3 border-t border-line px-5 pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone">
                      Your replies
                    </p>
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

                <details className="mt-4 border-t border-line" open={openId === message.id}>
                  <summary className="cursor-pointer list-none px-5 py-3 text-sm font-medium text-teal transition hover:bg-ivory/60">
                    Reply by email
                  </summary>
                  <form action={replyToMessage} className="space-y-3 border-t border-line px-5 py-4">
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
