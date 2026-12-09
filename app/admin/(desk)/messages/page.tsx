import { prisma } from "@/lib/db";
import { formatWhen } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  if (messages.length) {
    await prisma.contactMessage.updateMany({ where: { readAt: null }, data: { readAt: new Date() } });
  }
  return (
    <div>
      <h1 className="font-serif text-5xl">Messages</h1>
      <ul className="mt-6 space-y-4">
        {messages.map((message) => (
          <li key={message.id} className="border border-line bg-white p-4 text-sm">
            <p className="font-medium">{message.name} · {message.email}</p>
            <p className="text-xs text-stone">{message.topic} · {formatWhen(message.createdAt, true)}</p>
            <p className="mt-2 whitespace-pre-line">{message.message}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
