import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { releaseExpiredReservations } from "@/lib/checkout";
import { jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request, context: { params: Promise<{ reference: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { reference } = await context.params;
  const session = await getSession();
  const order = await prisma.order.findUnique({ where: { reference } });
  if (!order) return jsonError("Not found.", 404);
  if (order.userId && order.userId !== session?.id && session?.role !== "ADMIN") return jsonError("Not found.", 404);
  if (order.status === "CANCELLED") return jsonError("This order is already cancelled.");
  if (order.paymentStatus === "PAID") return jsonError("A paid order cannot be cancelled here.");
  // Any unpaid order can be cancelled before payment is completed.
  await prisma.order.update({
    where: { id: order.id },
    data: {
      status: "CANCELLED",
      paymentStatus: order.paymentStatus === "PENDING" ? "EXPIRED" : order.paymentStatus,
    },
  });
  await prisma.product.updateMany({
    where: { reservedOrderId: order.id },
    data: { reservedOrderId: null, reservedUntil: null },
  });
  await prisma.statusEvent.create({ data: { orderId: order.id, fromStatus: order.status, toStatus: "CANCELLED", note: "Cancelled by the customer." } });
  await releaseExpiredReservations();
  return NextResponse.json({ ok: true });
}
