import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession, readGuestKey } from "@/lib/auth";
import { jsonError, sameOrigin } from "@/lib/utils";

async function allowed(itemId: string) {
  const session = await getSession();
  const guestKey = await readGuestKey();
  const item = await prisma.cartItem.findUnique({ where: { id: itemId }, include: { cart: true, product: true } });
  if (!item) return null;
  const owns = (session && item.cart.userId === session.id) || (guestKey && item.cart.guestKey === guestKey);
  return owns ? item : null;
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { id } = await context.params;
  const item = await allowed(id);
  if (!item) return jsonError("Not found.", 404);
  const body = await request.json().catch(() => null);
  const quantity = item.product.isUnique ? 1 : Math.max(1, Math.min(5, Number(body?.quantity || 1)));
  await prisma.cartItem.update({ where: { id }, data: { quantity } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { id } = await context.params;
  const item = await allowed(id);
  if (!item) return jsonError("Not found.", 404);
  await prisma.cartItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
