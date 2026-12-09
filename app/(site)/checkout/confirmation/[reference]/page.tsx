import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { countryName } from "@/lib/countries";
import { formatUsd, formatWhen } from "@/lib/utils";
import { StatusTracker } from "@/components/status-tracker";
import { PaymentPanel } from "@/components/payment-panel";
import { mediaUrl } from "@/lib/files";

export const dynamic = "force-dynamic";

export default async function ConfirmationPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const session = await getSession();
  const order = await prisma.order.findUnique({ where: { reference }, include: { items: true, shipment: true } });
  if (!order) notFound();
  if (order.userId && session?.id !== order.userId && session?.role !== "ADMIN") notFound();
  const address = (order.address || {}) as Record<string, string>;
  const canPay = order.kind === "PURCHASE" && order.totalCents != null && order.paymentStatus !== "PAID" && order.status !== "CANCELLED";
  return (
    <div className="mx-auto max-w-3xl px-page-x py-14">
      <p className="text-[11px] uppercase tracking-[0.18em] text-stone">{order.kind === "ACQUISITION" ? "Request received" : "Order received"}</p>
      <h1 className="mt-3 font-serif text-5xl">{order.reference}</h1>
      <p className="mt-3 text-sm text-stone">A confirmation has been sent to {order.email}. {formatWhen(order.createdAt, true)}</p>
      <div className="mt-8"><StatusTracker status={order.status} /></div>
      <ul className="mt-8 space-y-3">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-4 border border-line bg-white p-3">
            {item.imageKey && <img src={mediaUrl(item.imageKey)} alt="" className="h-16 w-16 bg-sand object-contain" />}
            <div>
              <Link href={`/works/${item.slug}`} className="font-serif text-2xl">{item.title}</Link>
              <p className="text-sm text-stone">{item.unitPriceCents == null ? "Price on request" : formatUsd(item.unitPriceCents)}</p>
            </div>
          </li>
        ))}
      </ul>
      <dl className="mt-6 space-y-2 text-sm">
        <Row label="Subtotal" value={order.kind === "ACQUISITION" ? "To be quoted" : formatUsd(order.subtotalCents)} />
        <Row label="Shipping" value={order.shippingMethod ? `${order.shippingMethod}${order.shippingCents == null ? " · to be quoted" : ` · ${formatUsd(order.shippingCents)}`}` : "—"} />
        <Row label="Tax" value={order.taxCents ? formatUsd(order.taxCents) : "No studio tax added"} />
        <Row label="Total" value={order.totalCents == null ? "Pending" : formatUsd(order.totalCents)} />
        {address.line1 && <Row label="Ship to" value={`${address.line1}, ${address.city}, ${countryName(address.country || "")}`} />}
        {order.shipment?.trackingNumber && <Row label="Tracking" value={`${order.shipment.carrier || ""} ${order.shipment.trackingNumber}`} />}
      </dl>
      <div className="mt-8">
        <PaymentPanel
          orderId={order.id}
          canPay={canPay}
          amountLabel={order.totalCents == null ? null : formatUsd(order.totalCents)}
          reason={order.kind === "ACQUISITION" ? "This is an enquiry. The studio will reply with availability. No payment has been taken." : "Payment opens when the freight quote is confirmed."}
        />
      </div>
      {order.paymentStatus !== "PAID" && order.status === "RECEIVED" && (
        <p className="mt-4 text-sm text-stone">You can cancel this order from your account before payment is confirmed.</p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2">
      <dt className="text-stone">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
