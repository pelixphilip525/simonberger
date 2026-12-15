import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Admin issues a personalized wishlist acquisition offer. */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return jsonError("Unauthorized.", 401);

  let body: { userId?: string; productId?: string; discountPercent?: number; daysValid?: number };
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON.", 400);
  }
  if (!body.userId || !body.productId) return jsonError("userId and productId required.", 400);
  const pct = Math.min(10, Math.max(5, Number(body.discountPercent || 8)));
  const days = Math.max(1, Number(body.daysValid || 14));

  const [user, product, wish] = await Promise.all([
    prisma.user.findUnique({ where: { id: body.userId } }),
    prisma.product.findUnique({ where: { id: body.productId } }),
    prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId: body.userId, productId: body.productId } },
    }),
  ]);
  if (!user) return jsonError("Customer not found.", 404);
  if (!product || product.priceCents == null) return jsonError("Artwork must be priced.", 400);
  if (!wish) return jsonError("Artwork is not on this customer's wishlist.", 400);

  const promo = await prisma.promotion.findFirst({ where: { promotionType: "WISHLIST_OFFER" } });
  const entitlement = await prisma.customerEntitlement.create({
    data: {
      userId: body.userId,
      promotionId: promo?.id,
      benefitType: "WISHLIST_OFFER",
      sourceType: "ADMIN",
      sourceId: session.id,
      benefitValue: pct,
      benefitPayload: {
        productId: body.productId,
        originalPriceCents: product.priceCents,
      },
      status: "AVAILABLE",
      expiresAt: new Date(Date.now() + days * 86400000),
    },
  });

  return NextResponse.json({ entitlement });
}
