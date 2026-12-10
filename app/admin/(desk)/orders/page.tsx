import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatUsd, formatWhen, statusLabel } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, btnRow, btnSecondary, humanize, paymentTone, tableClass } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

export default async function OrdersAdmin() {
  const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Orders"
        description="Artwork enquiries and purchases, newest first. Open an order to update its status, shipping, and payments."
        actions={
          <a href="/api/admin/orders/export" className={btnSecondary}>
            Export CSV
          </a>
        }
      />

      <Panel padded={false}>
        {orders.length === 0 ? (
          <EmptyState title="No orders yet" text="Orders will appear here once collectors request or buy a work." />
        ) : (
          <div className={tableClass.wrap}>
            <table className={tableClass.table}>
              <thead className={tableClass.head}>
                <tr>
                  <th className={tableClass.th}>Reference</th>
                  <th className={tableClass.th}>Customer</th>
                  <th className={tableClass.th}>Status</th>
                  <th className={tableClass.th}>Payment</th>
                  <th className={tableClass.th}>Total</th>
                  <th className={tableClass.th}>Placed</th>
                  <th className={`${tableClass.th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((order) => (
                  <tr key={order.id} className={tableClass.row}>
                    <td className={tableClass.td}>
                      <Link href={`/admin/orders/${order.id}`} className="font-medium hover:text-teal">
                        {order.reference}
                      </Link>
                    </td>
                    <td className={tableClass.td}>{order.customerName}</td>
                    <td className={tableClass.td}>
                      <Pill tone="teal">{statusLabel(order.status)}</Pill>
                    </td>
                    <td className={tableClass.td}>
                      <Pill tone={paymentTone(order.paymentStatus)}>{humanize(order.paymentStatus)}</Pill>
                    </td>
                    <td className={`${tableClass.td} tabular-nums`}>
                      {order.totalCents == null ? "Quote" : formatUsd(order.totalCents)}
                    </td>
                    <td className={`${tableClass.td} text-stone`}>{formatWhen(order.createdAt)}</td>
                    <td className={`${tableClass.td} text-right`}>
                      <Link href={`/admin/orders/${order.id}`} className={btnRow}>
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
