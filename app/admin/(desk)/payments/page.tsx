import { prisma } from "@/lib/db";
import { acceptLatePayment } from "@/app/admin/actions";
import { formatWhen } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PaymentsAdmin() {
  const payments = await prisma.payment.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { order: true, commission: true } });
  return (
    <div>
      <h1 className="font-serif text-5xl">Payments</h1>
      <ul className="mt-6 space-y-3">
        {payments.map((payment) => (
          <li key={payment.id} className="border border-line bg-white p-4 text-sm">
            <p>{payment.status} · {payment.order?.reference || payment.commission?.reference} · {payment.tokenSymbol} on {payment.networkName}</p>
            <p className="mt-1 break-all text-xs text-stone">{payment.txHash || "No transaction yet"} · {formatWhen(payment.createdAt, true)}</p>
            {payment.failureReason && <p className="mt-1 text-stone">{payment.failureReason}</p>}
            {payment.status === "LATE_REVIEW" && (
              <form action={acceptLatePayment} className="mt-2">
                <input type="hidden" name="paymentId" value={payment.id} />
                <button className="text-teal">Accept after review</button>
              </form>
            )}
          </li>
        ))}
        {!payments.length && <p className="text-sm text-stone">No payments yet.</p>}
      </ul>
    </div>
  );
}
