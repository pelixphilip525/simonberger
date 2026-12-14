import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession, readGuestKey } from "@/lib/auth";
import { formatUsd } from "@/lib/utils";
import { CommissionConfirmationView } from "@/components/commission-confirmation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Commission Received" };

export default async function CommissionConfirmation({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const session = await getSession();
  const guest = await readGuestKey();
  const commission = await prisma.commission.findUnique({
    where: { reference: ref },
    include: { uploads: true },
  });
  if (!commission) notFound();
  const allowed =
    session?.role === "ADMIN" ||
    (session && commission.userId === session.id) ||
    (guest && commission.guestKey === guest) ||
    !commission.userId;
  if (!allowed && commission.userId) notFound();

  // Cancelled commissions are hidden from the collector UI.
  if (commission.status === "CANCELLED" && session?.role !== "ADMIN") {
    redirect(session ? "/account/commissions" : "/commissions/new");
  }

  const contact = (commission.contact || {}) as Record<string, string>;
  const canPay =
    commission.payableCents != null &&
    commission.paymentStatus !== "PAID" &&
    commission.status !== "CANCELLED";

  return (
    <CommissionConfirmationView
      commissionId={commission.id}
      reference={commission.reference}
      status={commission.status}
      paymentStatus={commission.paymentStatus}
      payableCents={commission.payableCents}
      payableLabel={commission.payableCents ? formatUsd(commission.payableCents) : null}
      canPay={canPay}
      uploadCount={commission.uploads.length}
      timelineNote={commission.timelineNote}
      contactEmail={session ? contact.email || session.email : null}
    />
  );
}
