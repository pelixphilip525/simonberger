import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { activeWallets, createPaymentIntent } from "@/lib/payments";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readGuestKey } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, jsonError, sameOrigin } from "@/lib/utils";

async function canAccess(orderId?: string, commissionId?: string) {
  const session = await getSession();
  const guest = await readGuestKey();
  if (orderId) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return false;
    if (session?.role === "ADMIN") return true;
    if (session && order.userId === session.id) return true;
    if (!order.userId && guest) return true;
    return false;
  }
  if (commissionId) {
    const commission = await prisma.commission.findUnique({ where: { id: commissionId } });
    if (!commission) return false;
    if (session?.role === "ADMIN") return true;
    if (session && commission.userId === session.id) return true;
    if (guest && commission.guestKey === guest) return true;
    return false;
  }
  return false;
}

export async function GET() {
  return NextResponse.json({ wallets: await activeWallets() });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  if (!rateLimit(`pay:${clientIp(request.headers)}`, 20, 10 * 60 * 1000).ok) return jsonError("Too many attempts.", 429);
  const body = await request.json().catch(() => null);
  const orderId = body?.orderId ? String(body.orderId) : undefined;
  const commissionId = body?.commissionId ? String(body.commissionId) : undefined;
  if (!(await canAccess(orderId, commissionId))) return jsonError("You cannot pay this order.", 403);
  try {
    const payment = await createPaymentIntent({
      orderId,
      commissionId,
      walletId: String(body?.walletId || ""),
      method: body?.method === "WALLET" ? "WALLET" : "TRANSFER",
    });
    const qr = await QRCode.toDataURL(payment.destination, { margin: 1, width: 280 });
    return NextResponse.json({ ...payment, qr });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Payment could not be started.");
  }
}
