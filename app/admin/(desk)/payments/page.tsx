import Link from "next/link";
import { prisma } from "@/lib/db";
import { acceptLatePayment } from "@/app/admin/actions";
import { formatWhen } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, btnRow, btnSecondary, humanize, paymentTone } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payments" };

export default async function PaymentsAdmin() {
  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { order: true, commission: true },
  });
  const needsReview = payments.filter((payment) => payment.status === "LATE_REVIEW").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Payments"
        description={
          needsReview > 0
            ? `${needsReview} late ${needsReview === 1 ? "payment needs" : "payments need"} review before it can be accepted.`
            : "Crypto payments received for orders and commissions, newest first."
        }
      />

      <Panel padded={false}>
        {payments.length === 0 ? (
          <EmptyState title="No payments yet" text="Payments will appear here once a client pays." />
        ) : (
          <ul className="divide-y divide-line">
            {payments.map((payment) => (
              <li key={payment.id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
                <div className="min-w-0 space-y-1.5 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={paymentTone(payment.status)}>{humanize(payment.status)}</Pill>
                    <span className="font-medium">{payment.order?.reference || payment.commission?.reference}</span>
                    <span className="text-stone">
                      {payment.tokenSymbol} on {payment.networkName}
                    </span>
                  </div>
                  <p className="break-all text-xs text-stone">
                    {payment.txHash || "No transaction yet"} · {formatWhen(payment.createdAt, true)}
                  </p>
                  {payment.failureReason && <p className="text-stone">{payment.failureReason}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  {payment.order && (
                    <Link href={`/admin/orders/${payment.order.id}`} className={btnRow}>
                      View order →
                    </Link>
                  )}
                  {payment.commission && (
                    <Link href={`/admin/commissions/${payment.commission.id}`} className={btnRow}>
                      View commission →
                    </Link>
                  )}
                  {payment.status === "LATE_REVIEW" && (
                    <form action={acceptLatePayment}>
                      <input type="hidden" name="paymentId" value={payment.id} />
                      <button type="submit" className={btnSecondary}>
                        Accept after review
                      </button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
