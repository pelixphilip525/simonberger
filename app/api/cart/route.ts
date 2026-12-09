import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureGuestKey, getSession } from "@/lib/auth";
import { addToCart, getOrCreateCart } from "@/lib/checkout";
import { toCard } from "@/lib/catalog";
import { jsonError, sameOrigin } from "@/lib/utils";

async function identity() {
  const session = await getSession();
  const guestKey = session ? null : await ensureGuestKey();
  return { session, guestKey };
}

export async function GET() {
  const session = await getSession();
  const { readGuestKey } = await import("@/lib/auth");
  const guestKey = session ? null : await readGuestKey();
  if (!session && !guestKey) return NextResponse.json({ items: [], count: 0 });
  const cart = await getOrCreateCart(session?.id || null, guestKey);
  const items = (cart?.items || []).map((item) => ({
    id: item.id,
    quantity: item.quantity,
    product: toCard(item.product),
  }));
  return NextResponse.json({ items, count: items.reduce((sum, item) => sum + item.quantity, 0) });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const body = await request.json().catch(() => null);
  const { session, guestKey } = await identity();
  if (!guestKey && !session) return jsonError("Cart could not be opened.");
  try {
    await addToCart({
      userId: session?.id || null,
      guestKey: guestKey || session?.id || "",
      productId: String(body?.productId || ""),
      quantity: Number(body?.quantity || 1),
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not update the cart.");
  }
  return GET();
}
