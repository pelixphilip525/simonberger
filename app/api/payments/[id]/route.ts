import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession, readGuestKey } from "@/lib/auth";
import { presentPayment, submitPaymentHash, verifyPayment } from "@/lib/payments";
import { jsonError, sameOrigin } from "@/lib/utils";

async function allowed(id: string) {
  const payment = await prisma.payment.findUnique({ where: { id }, include: { order: true, commission: true } });
  if (!payment) return null;
  const session = await getSession();
  if (session?.role === "ADMIN") return payment;
  const guest = await readGuestKey();
  if (payment.order) {
    if (session && payment.order.userId === session.id) return payment;
    if (!payment.order.userId) return payment;
  }
  if (payment.commission) {
    if (session && payment.commission.userId === session.id) return payment;
    if (guest && payment.commission.guestKey === guest) return payment;
  }
  return null;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const payment = await allowed(id);
  if (!payment) return jsonError("Not found.", 404);
  try {
    if (payment.txHash && payment.status !== "CONFIRMED" && payment.status !== "FAILED") {
      return NextResponse.json(await verifyPayment(payment.id));
    }
    const wallet = payment.walletConfigId
      ? await prisma.walletConfig.findUnique({ where: { id: payment.walletConfigId } })
      : null;
    return NextResponse.json(presentPayment(payment, wallet));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not read the payment.");
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { id } = await context.params;
  const payment = await allowed(id);
  if (!payment) return jsonError("Not found.", 404);
  const body = await request.json().catch(() => null);
  try {
    return NextResponse.json(await submitPaymentHash({ paymentId: id, txHash: String(body?.txHash || ""), fromAddress: body?.fromAddress }));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "The transaction could not be verified.");
  }
}
