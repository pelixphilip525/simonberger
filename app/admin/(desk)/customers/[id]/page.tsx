import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatWhen } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id }, include: { orders: true, commissions: true, addresses: true } });
  if (!user) notFound();
  return (
    <div>
      <h1 className="font-serif text-5xl">{user.name}</h1>
      <p className="mt-2 text-sm text-stone">{user.email} · {user.role}</p>
      <h2 className="mt-8 font-serif text-3xl">Orders</h2>
      <ul className="mt-2 text-sm">{user.orders.map((order) => <li key={order.id}>{order.reference} · {formatWhen(order.createdAt)}</li>)}</ul>
      <h2 className="mt-6 font-serif text-3xl">Commissions</h2>
      <ul className="mt-2 text-sm">{user.commissions.map((item) => <li key={item.id}>{item.reference} · {item.status}</li>)}</ul>
    </div>
  );
}
