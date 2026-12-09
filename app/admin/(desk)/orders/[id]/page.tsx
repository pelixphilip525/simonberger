import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updateOrder, recordRefund } from "@/app/admin/actions";
import { formatUsd } from "@/lib/utils";

export const dynamic = "force-dynamic";

const statuses = ["RECEIVED", "PAYMENT_CONFIRMED", "DESIGN_PREPARATION", "PRODUCTION", "INSPECTION", "DISPATCHED", "DELIVERED", "CANCELLED"];

export default async function OrderAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true, payments: true, shipment: true, messages: true } });
  if (!order) notFound();
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-5xl">{order.reference}</h1>
      <p className="mt-2 text-sm text-stone">{order.email} · {order.kind} · {order.paymentStatus}</p>
      <ul className="mt-4 text-sm">{order.items.map((item) => <li key={item.id}>{item.title} · {item.unitPriceCents == null ? "Unpriced" : formatUsd(item.unitPriceCents)}</li>)}</ul>
      <form action={updateOrder} className="mt-6 grid gap-3 border border-line bg-white p-5">
        <input type="hidden" name="id" value={order.id} />
        <label><span className="label">Status</span>
          <select className="field" name="status" defaultValue={order.status}>{statuses.map((status) => <option key={status}>{status}</option>)}</select>
        </label>
        <label><span className="label">Quoted artwork price USD</span><input className="field" name="price" defaultValue={order.subtotalCents ? (order.subtotalCents / 100).toString() : ""} /></label>
        <label><span className="label">Shipping USD, blank to keep it quoted</span><input className="field" name="shipping" defaultValue={order.shippingCents == null ? "" : (order.shippingCents / 100).toString()} /></label>
        <label><span className="label">Carrier</span><input className="field" name="carrier" defaultValue={order.shipment?.carrier || ""} /></label>
        <label><span className="label">Tracking</span><input className="field" name="tracking" defaultValue={order.shipment?.trackingNumber || ""} /></label>
        <label><span className="label">Internal notes</span><textarea className="field min-h-24" name="internalNotes" defaultValue={order.internalNotes} /></label>
        <button className="bg-teal px-4 py-3 text-sm text-white">Save order</button>
      </form>
      <div className="mt-6 space-y-3">
        {order.payments.map((payment) => (
          <form key={payment.id} action={recordRefund} className="border border-line p-4 text-sm">
            <input type="hidden" name="paymentId" value={payment.id} />
            <p>{payment.status} · {payment.tokenSymbol} · {payment.txHash || "No hash"}</p>
            <input className="field mt-2" name="txHash" placeholder="Refund transaction hash, if sent" />
            <button className="mt-2 text-sm text-red-900">Record refund</button>
          </form>
        ))}
      </div>
    </div>
  );
}
