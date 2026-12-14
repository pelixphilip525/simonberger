import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { accessibleCommission } from "@/lib/commissions";
import { jsonError, sameOrigin } from "@/lib/utils";

/** Cancel an unpaid commission before payment is completed. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { id } = await context.params;
  const access = await accessibleCommission(id);
  if (!access) return jsonError("Not found.", 404);

  const { row } = access;
  if (row.status === "CANCELLED") return jsonError("This commission is already cancelled.");
  if (row.paymentStatus === "PAID") return jsonError("A paid commission cannot be cancelled here.");

  await prisma.commission.update({
    where: { id: row.id },
    data: {
      status: "CANCELLED",
      paymentStatus: row.paymentStatus === "UNPAID" || row.paymentStatus === "PENDING" ? "EXPIRED" : row.paymentStatus,
    },
  });
  await prisma.statusEvent.create({
    data: {
      commissionId: row.id,
      fromStatus: row.status,
      toStatus: "CANCELLED",
      note: "Cancelled by the customer before payment.",
    },
  });

  revalidatePath("/account/commissions");
  revalidatePath("/account");
  revalidatePath(`/commissions/confirmation/${row.reference}`);
  revalidatePath("/admin/commissions");

  return NextResponse.json({ ok: true, reference: row.reference });
}
