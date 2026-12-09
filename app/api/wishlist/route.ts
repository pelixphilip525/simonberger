import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { jsonError, sameOrigin } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ids: [] });
  const rows = await prisma.wishlistItem.findMany({ where: { userId: session.id }, select: { productId: true } });
  return NextResponse.json({ ids: rows.map((row) => row.productId) });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const session = await getSession();
  if (!session) return jsonError("Sign in to save a wishlist on your account.", 401);
  const body = await request.json().catch(() => ({}));
  if (Array.isArray(body?.ids)) {
    for (const id of body.ids.slice(0, 100)) {
      const product = await prisma.product.findUnique({ where: { id: String(id) } });
      if (!product) continue;
      await prisma.wishlistItem.upsert({
        where: { userId_productId: { userId: session.id, productId: product.id } },
        create: { userId: session.id, productId: product.id },
        update: {},
      });
    }
  } else if (body?.productId) {
    const product = await prisma.product.findUnique({ where: { id: String(body.productId) } });
    if (!product) return jsonError("That work is not listed.");
    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId: session.id, productId: product.id } },
    });
    if (existing) await prisma.wishlistItem.delete({ where: { id: existing.id } });
    else await prisma.wishlistItem.create({ data: { userId: session.id, productId: product.id } });
  }
  const rows = await prisma.wishlistItem.findMany({ where: { userId: session.id }, select: { productId: true } });
  return NextResponse.json({ ids: rows.map((row) => row.productId) });
}
