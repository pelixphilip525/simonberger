import Link from "next/link";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const [products, orders, commissions, wallets, messages, subscribers] = await Promise.all([
    prisma.product.count({ where: { published: true, priceCents: null } }),
    prisma.order.count({ where: { paymentStatus: { in: ["UNPAID", "AWAITING_QUOTE", "PENDING"] } } }),
    prisma.commission.count({ where: { status: "SUBMITTED" } }),
    prisma.walletConfig.count({ where: { active: true } }),
    prisma.contactMessage.count({ where: { readAt: null } }),
    prisma.newsletterSubscriber.count({ where: { active: true } }),
  ]);
  const checks = [
    [wallets === 0, "Add a receiving wallet before any crypto payment can be taken.", "/admin/wallets"],
    [products > 0, `${products} published works have no price. They stay on request until you enter one.`, "/admin/products"],
    [messages > 0, `${messages} unread messages.`, "/admin/messages"],
  ] as const;
  return (
    <div>
      <h1 className="font-serif text-5xl">Overview</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open orders" value={orders} href="/admin/orders" />
        <Stat label="New commissions" value={commissions} href="/admin/commissions" />
        <Stat label="Active wallets" value={wallets} href="/admin/wallets" />
        <Stat label="Subscribers" value={subscribers} href="/admin/newsletter" />
      </div>
      <ul className="mt-8 space-y-3">
        {checks.filter(([on]) => on).map(([, text, href]) => (
          <li key={href} className="border border-line bg-white px-4 py-3 text-sm">
            {text} <Link href={href} className="text-teal">Open</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="border border-line bg-white p-4">
      <p className="text-[11px] uppercase tracking-[0.16em] text-stone">{label}</p>
      <p className="mt-2 font-serif text-4xl">{value}</p>
    </Link>
  );
}
