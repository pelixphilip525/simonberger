import { prisma } from "@/lib/db";
import { formatWhen } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function NewsletterAdmin() {
  const rows = await prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="font-serif text-5xl">Newsletter</h1>
      <ul className="mt-6 text-sm">
        {rows.map((row) => (
          <li key={row.id} className="border-t border-line py-2">{row.email} · {row.active ? "Active" : "Unsubscribed"} · {formatWhen(row.createdAt)}</li>
        ))}
      </ul>
    </div>
  );
}
