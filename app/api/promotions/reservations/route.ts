import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function releaseExpired() {
  const now = new Date();
  const expired = await prisma.artworkReservation.findMany({
    where: { status: "ACTIVE", expiresAt: { lt: now } },
  });
  for (const row of expired) {
    await prisma.artworkReservation.update({
      where: { id: row.id },
      data: { status: "EXPIRED" },
    });
    await prisma.product.updateMany({
      where: { id: row.productId, reservedOrderId: null },
      data: { reservedUntil: null },
    });
  }
}

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Sign in required.", 401);
  await releaseExpired();
  const reservations = await prisma.artworkReservation.findMany({
    where: { userId: session.id },
    include: { product: { include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } } },
    orderBy: { reservedAt: "desc" },
  });
  return NextResponse.json({ reservations });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return jsonError("Sign in required.", 401);
  await releaseExpired();

  let body: { action?: string; productId?: string; reservationId?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON.", 400);
  }

  if (body.action === "release") {
    const id = body.reservationId;
    if (!id) return jsonError("reservationId required.", 400);
    const row = await prisma.artworkReservation.findFirst({
      where: { id, userId: session.id, status: "ACTIVE" },
    });
    if (!row) return jsonError("Reservation not found.", 404);
    await prisma.artworkReservation.update({
      where: { id },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });
    await prisma.product.update({
      where: { id: row.productId },
      data: { reservedUntil: null, reservedOrderId: null },
    });
    return NextResponse.json({ ok: true });
  }

  const productId = body.productId;
  if (!productId) return jsonError("productId required.", 400);

  const settings = await prisma.promotionSettings.findUnique({ where: { id: "default" } });
  const hours = settings?.reservationHours ?? 48;

  const activeCount = await prisma.artworkReservation.count({
    where: { userId: session.id, status: "ACTIVE", expiresAt: { gt: new Date() } },
  });
  if (activeCount >= 1) {
    return jsonError("You already have an active complimentary reservation.", 400);
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, published: true, availability: { in: ["AVAILABLE", "ON_REQUEST"] } },
  });
  if (!product) return jsonError("Artwork unavailable.", 404);
  if (product.reservedUntil && product.reservedUntil > new Date()) {
    return jsonError("This artwork is already reserved.", 409);
  }

  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
  const reservation = await prisma.$transaction(async (tx) => {
    const fresh = await tx.product.findUnique({ where: { id: productId } });
    if (!fresh || (fresh.reservedUntil && fresh.reservedUntil > new Date())) {
      throw new Error("This artwork was just reserved by another collector.");
    }
    const created = await tx.artworkReservation.create({
      data: {
        productId,
        userId: session.id,
        expiresAt,
        status: "ACTIVE",
      },
    });
    await tx.product.update({
      where: { id: productId },
      data: { reservedUntil: expiresAt },
    });
    return created;
  });

  return NextResponse.json({ reservation });
}
