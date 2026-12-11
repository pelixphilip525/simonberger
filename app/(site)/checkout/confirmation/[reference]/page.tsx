import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { countryName } from "@/lib/countries";
import { formatUsd, formatWhen } from "@/lib/utils";
import { StatusTracker } from "@/components/status-tracker";
import { PaymentPanel } from "@/components/payment-panel";
import { Icon } from "@/components/icons";
import { mediaUrl } from "@/lib/files";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return { title: `Order ${reference}` };
}

export default async function ConfirmationPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const session = await getSession();
  const order = await prisma.order.findUnique({
    where: { reference },
    include: { items: true, shipment: true, payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!order) notFound();
  if (order.userId && session?.id !== order.userId && session?.role !== "ADMIN") notFound();

  const address = (order.address || {}) as Record<string, string>;
  const isAcquisition = order.kind === "ACQUISITION";
  const isCancelled = order.status === "CANCELLED";
  const latestPayment = order.payments[0];
  const paymentVerified = order.paymentStatus === "PAID" || latestPayment?.status === "CONFIRMED";
  // "Payment Confirmed" is only shown once a payment has been verified.
  const trackerStatus = order.status === "PAYMENT_CONFIRMED" && !paymentVerified ? "RECEIVED" : order.status;
  // Purchases and quoted enquiries can be paid once a total exists (same rule as the payment API).
  const canPay = order.totalCents != null && order.paymentStatus !== "PAID" && !isCancelled;
  const canCancel = !isCancelled && order.paymentStatus !== "PAID" && order.status === "RECEIVED";

  const kicker = isCancelled
    ? "Order cancelled"
    : isAcquisition
      ? "Request received"
      : "Order received";

  const notice = buildNotice({
    isAcquisition,
    isCancelled,
    canPay,
    paymentStatus: order.paymentStatus,
    totalCents: order.totalCents,
    latestPaymentStatus: latestPayment?.status,
  });

  return (
    <div className="min-h-[70vh] bg-[#F5F0EB]">
      <div className="mx-auto box-border w-full max-w-[1120px] px-4 pb-16 pt-8 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8 lg:pb-16 lg:pt-12 xl:px-8">
        <div className="mx-auto w-full max-w-[1040px]">
          {/* Confirmation header */}
          <header className="text-center">
            <p className="inline-flex items-center justify-center gap-5 font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[11px] font-medium uppercase tracking-[0.22em] text-[#103F38] sm:text-[12px] sm:tracking-[0.28em]">
              <span className="hidden h-px w-10 bg-[#C8C3B9] sm:block sm:w-12" aria-hidden />
              <span>{kicker}</span>
              <span className="hidden h-px w-10 bg-[#C8C3B9] sm:block sm:w-12" aria-hidden />
            </p>

            <h1 className="mt-[18px] break-words font-[family-name:var(--font-gallery-serif),Georgia,serif] text-[clamp(1.875rem,4.5vw,3.75rem)] font-normal leading-[1.15] tracking-[-0.02em] text-[#171917]">
              {order.reference}
            </h1>

            <p className="mx-auto mt-3 max-w-[800px] font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[13px] leading-[1.65] text-[#62645F] sm:text-[14px] lg:text-[15px]">
              A confirmation has been sent to {order.email}. {formatWhen(order.createdAt, true)}
            </p>
          </header>

          {/* Tracking stages */}
          <div className="mt-8 sm:mt-9 lg:mt-9">
            <StatusTracker status={trackerStatus} />
          </div>

          {/* Artwork cards */}
          <ul className="mt-7 space-y-3 sm:mt-8">
            {order.items.map((item) => (
              <li key={item.id}>
                <article className="flex min-h-[144px] flex-col gap-4 rounded-2xl border border-[#DEDAD4] bg-[#FAF7F3] p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5 lg:gap-7 lg:p-6">
                  <div className="flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#DEDAD4] bg-[#EAE6E1] p-2 sm:h-[112px] sm:w-[112px] lg:h-[124px] lg:w-[124px]">
                    {item.imageKey ? (
                      <img
                        src={mediaUrl(item.imageKey)}
                        alt={item.title}
                        className="h-full w-full object-contain object-center"
                      />
                    ) : (
                      <Icon name="image" className="h-6 w-6 text-[#62645F]" />
                    )}
                  </div>

                  <span className="hidden h-20 w-px shrink-0 bg-[#DEDAD4] sm:block lg:h-[100px]" aria-hidden />

                  <div className="min-w-0 flex-1">
                    <h2 className="font-[family-name:var(--font-gallery-serif),Georgia,serif] text-[26px] font-medium leading-[1.2] text-[#171917] sm:text-[28px] lg:text-[32px] xl:text-[36px]">
                      <Link
                        href={`/works/${item.slug}`}
                        className="transition-colors duration-180 hover:text-[#103F38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]"
                      >
                        {item.title}
                      </Link>
                    </h2>
                    <p className="mt-2 font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[15px] leading-[1.5] text-[#62645F] sm:text-[16px]">
                      {item.unitPriceCents == null ? "Price on request" : formatUsd(item.unitPriceCents)}
                      {item.quantity > 1 ? ` · Qty ${item.quantity}` : ""}
                    </p>
                  </div>
                </article>
              </li>
            ))}
          </ul>

          {/* Financial summary */}
          <dl className="mt-6 flex w-full flex-col sm:mt-6">
            <SummaryRow
              label="Subtotal"
              value={isAcquisition && order.subtotalCents === 0 ? "To be quoted" : formatUsd(order.subtotalCents)}
            />
            <SummaryRow
              label="Shipping"
              value={shippingValue(order)}
            />
            <SummaryRow label="Tax" value={order.taxCents ? formatUsd(order.taxCents) : "No studio tax added"} />
            <SummaryRow
              label="Total"
              value={order.totalCents == null ? "Pending" : formatUsd(order.totalCents)}
              emphasize
            />
            {address.line1 && (
              <SummaryRow
                label="Ship to"
                value={`${address.line1}, ${address.city}${address.country ? `, ${countryName(address.country)}` : ""}`}
              />
            )}
            {order.shipment?.trackingNumber && (
              <SummaryRow
                label="Tracking"
                value={`${order.shipment.carrier ? `${order.shipment.carrier} · ` : ""}${order.shipment.trackingNumber}`}
              />
            )}
          </dl>

          {/* Information notice + payment */}
          <div className="mt-7 sm:mt-8">
            {notice && (
              <div
                role="status"
                className="mb-4 flex min-h-16 items-center gap-4 rounded-[12px] border border-[#C8D2C5] bg-[#E9EDE6] px-4 py-4 sm:gap-[18px] sm:px-5 sm:py-5"
              >
                <Icon name="info" className="h-6 w-6 shrink-0 text-[#103F38]" />
                <span className="hidden h-8 w-px shrink-0 bg-[#C8D2C5] sm:block" aria-hidden />
                <p className="font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[14px] font-normal leading-[1.65] text-[#454945]">
                  {notice}
                </p>
              </div>
            )}

            {canPay && (
              <div className="rounded-[12px] border border-[#DEDAD4] bg-[#FAF7F3] p-4 sm:p-5">
                <PaymentPanel
                  orderId={order.id}
                  canPay={canPay}
                  amountCents={order.totalCents}
                  amountLabel={order.totalCents == null ? null : formatUsd(order.totalCents)}
                  reason={undefined}
                />
              </div>
            )}
          </div>

          {/* Cancellation */}
          {canCancel && (
            <p className="mt-[18px] text-center font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[13px] leading-[1.6] text-[#62645F] sm:text-[14px]">
              You can cancel this order from{" "}
              <Link
                href="/account/orders"
                className="underline decoration-[#C8C3B9] underline-offset-4 transition-colors duration-180 hover:text-[#103F38] hover:decoration-[#103F38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]"
              >
                your account
              </Link>{" "}
              before payment is confirmed.
            </p>
          )}

          {/* Optional navigation */}
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:mt-10 sm:flex-row sm:items-center sm:gap-3">
            <Link
              href={session ? "/account/orders" : "/works"}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-[#103F38] px-6 font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[14px] font-semibold text-white transition-colors duration-180 hover:bg-[#185349] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38] active:bg-[#0B302A] sm:h-[52px]"
            >
              <span>{session ? "View My Orders" : "Continue Exploring"}</span>
              <Icon name="arrowRight" className="h-[18px] w-[18px]" />
            </Link>
            {session && (
              <Link
                href="/works"
                className="inline-flex h-12 items-center justify-center rounded-[10px] border border-[#D7D2CC] bg-transparent px-6 font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[14px] font-semibold text-[#103F38] transition-colors duration-180 hover:border-[#103F38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38] sm:h-[52px]"
              >
                Continue Exploring
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function shippingValue(order: { shippingMethod: string | null; shippingCents: number | null }) {
  // Never show an unquoted shipping cost as free: unknown means "to be quoted".
  if (order.shippingCents == null) {
    return order.shippingMethod ? `${order.shippingMethod} · to be quoted` : "To be quoted";
  }
  const amount = formatUsd(order.shippingCents);
  return order.shippingMethod ? `${order.shippingMethod} · ${amount}` : amount;
}

function SummaryRow({
  label,
  value,
  emphasize = false,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div
      className={
        emphasize
          ? "grid min-h-14 grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-center border-t border-[#C8C3B9] px-4 py-4"
          : "grid min-h-12 grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-center border-b border-[#DEDAD4] px-4 py-3"
      }
    >
      <dt
        className={
          emphasize
            ? "font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[16px] font-semibold text-[#171917]"
            : "font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[14px] font-normal text-[#62645F] sm:text-[15px]"
        }
      >
        {label}
      </dt>
      <dd
        className={
          emphasize
            ? "text-right font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[17px] font-medium text-[#171917]"
            : "text-right font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[14px] font-medium text-[#171917] sm:text-[15px]"
        }
      >
        {value}
      </dd>
    </div>
  );
}

function buildNotice({
  isAcquisition,
  isCancelled,
  canPay,
  paymentStatus,
  totalCents,
  latestPaymentStatus,
}: {
  isAcquisition: boolean;
  isCancelled: boolean;
  canPay: boolean;
  paymentStatus: string;
  totalCents: number | null;
  latestPaymentStatus?: string;
}) {
  if (isCancelled) {
    return "This order has been cancelled. No further payment or fulfilment will take place.";
  }
  if (paymentStatus === "PAID" || latestPaymentStatus === "CONFIRMED") {
    return "Payment has been verified by the studio. Fulfilment will continue according to the stages above.";
  }
  if (latestPaymentStatus === "SUBMITTED" || latestPaymentStatus === "PENDING") {
    return "Payment confirmation is pending. The order is marked paid only after the studio verifies the transaction.";
  }
  if (canPay) {
    return "A quotation is ready. You can pay securely from this page when you are ready.";
  }
  if (isAcquisition) {
    return "This is an enquiry. The studio will reply with availability. No payment has been taken.";
  }
  if (totalCents == null) {
    return "Payment opens when the freight quote is confirmed. No payment has been taken yet.";
  }
  return null;
}
