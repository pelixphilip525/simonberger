import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updateOrder, recordRefund } from "@/app/admin/actions";
import { formatUsd, statusLabel } from "@/lib/utils";
import { AdminField, PageHeader, Panel, Pill, btnPrimary, btnDanger, humanize, paymentTone } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const statuses = ["RECEIVED", "PAYMENT_CONFIRMED", "DESIGN_PREPARATION", "PRODUCTION", "INSPECTION", "DISPATCHED", "DELIVERED", "CANCELLED"];

export default async function OrderAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true, payments: true, shipment: true, messages: true } });
  if (!order) notFound();
  const isPaid = order.paymentStatus === "PAID";
  const currentIdx = statuses.indexOf(order.status);
  const selectableStatuses = isPaid
    ? statuses.filter((s, idx) => {
        if (s === "CANCELLED") return true;
        if (s === "RECEIVED" || s === "PAYMENT_CONFIRMED") return s === order.status;
        return currentIdx === -1 || idx >= currentIdx;
      })
    : statuses;
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Sales"
        title={order.reference}
        description={`${order.email} · ${humanize(order.kind)} · ${statusLabel(order.paymentStatus)}`}
        actions={
          <Link href="/admin/orders" className="text-sm text-stone transition hover:text-ink">
            All orders
          </Link>
        }
      />

      <Panel>
        <h2 className="font-serif text-2xl tracking-tight">Line items</h2>
        <ul className="mt-4 divide-y divide-line">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0">
              <span>{item.title}</span>
              <span className="shrink-0 text-stone">{item.unitPriceCents == null ? "Unpriced" : formatUsd(item.unitPriceCents)}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <h2 className="font-serif text-2xl tracking-tight">Fulfilment</h2>
        <form action={updateOrder} className="mt-5 grid gap-4">
          <input type="hidden" name="id" value={order.id} />
          <AdminField label="Status">
            <select className="field" name="status" defaultValue={order.status}>
              {selectableStatuses.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status)}
                </option>
              ))}
            </select>
          </AdminField>
          <AdminField
            label="Quoted artwork price USD"
            hint={isPaid ? "Locked after payment is confirmed." : undefined}
          >
            <input
              className="field disabled:bg-ivory/70 disabled:text-stone"
              name="price"
              disabled={isPaid}
              defaultValue={order.subtotalCents ? (order.subtotalCents / 100).toString() : ""}
            />
          </AdminField>
          <AdminField
            label="Shipping USD"
            hint={isPaid ? "Locked after payment is confirmed." : "Leave blank to keep it quoted"}
          >
            <input
              className="field disabled:bg-ivory/70 disabled:text-stone"
              name="shipping"
              disabled={isPaid}
              defaultValue={order.shippingCents == null ? "" : (order.shippingCents / 100).toString()}
            />
          </AdminField>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Carrier">
              <input className="field" name="carrier" defaultValue={order.shipment?.carrier || ""} />
            </AdminField>
            <AdminField label="Tracking">
              <input className="field" name="tracking" defaultValue={order.shipment?.trackingNumber || ""} />
            </AdminField>
          </div>
          <AdminField label="Internal notes">
            <textarea className="field min-h-24" name="internalNotes" defaultValue={order.internalNotes} />
          </AdminField>
          <div>
            <button className={btnPrimary}>Save order</button>
          </div>
        </form>
      </Panel>

      {order.payments.length > 0 && (
        <Panel>
          <h2 className="font-serif text-2xl tracking-tight">Payments</h2>
          <div className="mt-5 space-y-4">
            {order.payments.map((payment) => (
              <form key={payment.id} action={recordRefund} className="border-t border-line pt-4 first:border-0 first:pt-0">
                <input type="hidden" name="paymentId" value={payment.id} />
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Pill tone={paymentTone(payment.status)}>{humanize(payment.status)}</Pill>
                  <span className="text-stone">
                    {payment.tokenSymbol}
                    {payment.txHash ? ` · ${payment.txHash}` : " · No hash"}
                  </span>
                </div>
                <AdminField label="Refund transaction hash" className="mt-3">
                  <input className="field" name="txHash" placeholder="If a refund was sent" />
                </AdminField>
                <button className={`${btnDanger} mt-3`}>Record refund</button>
              </form>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
