import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureGuestKey, getSession } from "@/lib/auth";
import { addToCart, getOrCreateCart } from "@/lib/checkout";
import { toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { jsonError, sameOrigin } from "@/lib/utils";
import { sweepAbandonedCartsNow } from "@/lib/abandoned-carts";

async function identity() {
  const session = await getSession();
  const guestKey = session ? null : await ensureGuestKey();
  return { session, guestKey };
}

export async function GET() {
  await sweepAbandonedCartsNow().catch(() => undefined);
  const session = await getSession();
  const { readGuestKey } = await import("@/lib/auth");
  const guestKey = session ? null : await readGuestKey();
  if (!session && !guestKey) return NextResponse.json({ items: [], count: 0 });
  const cart = await getOrCreateCart(session?.id || null, guestKey);
  const cards = await withCataloguePricing(
    (cart?.items || []).map((item) => toCard(item.product)),
    session?.id ?? null,
  );
  const items = (cart?.items || []).map((item, index) => ({
    id: item.id,
    quantity: item.quantity,
    product: cards[index],
  }));
  return NextResponse.json({ items, count: items.reduce((sum, item) => sum + item.quantity, 0) });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const body = await request.json().catch(() => null);
  const session = await getSession();
  if (!session) return jsonError("Please sign in or create an account to add items to your basket.", 401);
  try {
    await addToCart({
      userId: session.id,
      guestKey: session.id,
      productId: String(body?.productId || ""),
      quantity: Number(body?.quantity || 1),
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not update the cart.");
  }
  return NextResponse.json({ ok: true });
}
