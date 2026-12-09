import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatUsd, formatWhen, statusLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OrdersAdmin() {
  const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { items: true } });
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-serif text-5xl">Orders</h1>
        <a href="/api/admin/orders/export" className="text-sm text-teal">Export CSV</a>
      </div>
      <table className="mt-6 w-full text-left text-sm">
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="border-t border-line">
              <td className="py-3"><Link href={`/admin/orders/${order.id}`} className="hover:text-teal">{order.reference}</Link></td>
              <td>{order.customerName}</td>
              <td>{statusLabel(order.status)}</td>
              <td>{order.totalCents == null ? "Quote" : formatUsd(order.totalCents)}</td>
              <td className="text-stone">{formatWhen(order.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
