import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

type ReplyRow = {
  id: string;
  messageId: string;
  body: string;
  sentTo: string;
  delivered: boolean;
  createdAt: Date;
};

export type SerializedReply = {
  id: string;
  messageId: string;
  body: string;
  sentTo: string;
  delivered: boolean;
  createdAt: string;
};

export type SerializedMessage = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  readAt: string | null;
  createdAt: string;
  product: { id: string; title: string; slug: string } | null;
  replies: SerializedReply[];
};

export async function loadSerializedMessages(): Promise<SerializedMessage[]> {
  const messages = await prisma.contactMessage.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const messageIds = messages.map((m) => m.id);
  const replies = messageIds.length
    ? await prisma.$queryRaw<ReplyRow[]>`
        SELECT "id", "messageId", "body", "sentTo", "delivered", "createdAt"
        FROM "MessageReply"
        WHERE "messageId" IN (${Prisma.join(messageIds)})
        ORDER BY "createdAt" ASC
      `
    : [];

  const repliesByMessage = new Map<string, SerializedReply[]>();
  for (const r of replies) {
    const list = repliesByMessage.get(r.messageId) ?? [];
    list.push({
      id: r.id,
      messageId: r.messageId,
      body: r.body,
      sentTo: r.sentTo,
      delivered: Boolean(r.delivered),
      createdAt: new Date(r.createdAt).toISOString(),
    });
    repliesByMessage.set(r.messageId, list);
  }

  const productIds = [...new Set(messages.map((m) => m.productId).filter((id): id is string => Boolean(id)))];
  const products = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, title: true, slug: true },
      })
    : [];
  const productById = new Map(products.map((p) => [p.id, p]));

  return messages.map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    topic: m.topic,
    message: m.message,
    readAt: m.readAt ? m.readAt.toISOString() : null,
    createdAt: m.createdAt.toISOString(),
    product: m.productId ? (productById.get(m.productId) ?? null) : null,
    replies: repliesByMessage.get(m.id) ?? [],
  }));
}
