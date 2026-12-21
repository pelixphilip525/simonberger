import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { cardListInclude, catalogJoin, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { jsonError, sameOrigin } from "@/lib/utils";
import { isDbConnectionError, OFFLINE_MESSAGE } from "@/lib/db-errors";

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store, max-age=0" };

async function wishlistIds(userId: string) {
  const rows = await prisma.wishlistItem.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: { productId: true },
  });
  return rows.map((row) => row.productId);
}

async function wishlistPayload(userId: string, full: boolean) {
  if (!full) {
    return { ids: await wishlistIds(userId), products: undefined as undefined };
  }

  const rows = await prisma.wishlistItem.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      product: {
        include: cardListInclude,
      },
    },
    ...catalogJoin,
  });

  const published = rows.filter((row) => row.product.published);
  const ids = published.map((row) => row.productId);
  if (!published.length) return { ids, products: [] };

  const products = await withCataloguePricing(
    published.map((row) => toCard(row.product)),
    userId,
  );
  return { ids, products };
}

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ ids: [], products: [] }, { headers: PRIVATE_HEADERS });
    }
    const full = new URL(request.url).searchParams.get("view") === "full";
    const payload = await wishlistPayload(session.id, full);
    return NextResponse.json(payload, { headers: PRIVATE_HEADERS });
  } catch (error) {
    if (isDbConnectionError(error)) {
      return NextResponse.json({ error: OFFLINE_MESSAGE, code: "OFFLINE" }, { status: 503, headers: PRIVATE_HEADERS });
    }
    throw error;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const session = await getSession();
  if (!session) return jsonError("Sign in to save a wishlist on your account.", 401);
  const body = await request.json().catch(() => ({}));

  try {
    if (Array.isArray(body?.ids)) {
      const ids = [...new Set((body.ids as unknown[]).map((id) => String(id)).filter(Boolean))].slice(0, 100);
      if (ids.length) {
        const products = await prisma.product.findMany({
          where: { id: { in: ids }, published: true },
          select: { id: true },
        });
        if (products.length) {
          await prisma.wishlistItem.createMany({
            data: products.map((product) => ({ userId: session.id, productId: product.id })),
            skipDuplicates: true,
          });
        }
      }
    } else if (body?.productId) {
      const productId = String(body.productId);
      const product = await prisma.product.findFirst({
        where: { id: productId, published: true },
        select: { id: true },
      });
      if (!product) return jsonError("That work is not listed.");

      if (body?.intent === "remove") {
        await prisma.wishlistItem.deleteMany({ where: { userId: session.id, productId: product.id } });
      } else if (body?.intent === "add") {
        await prisma.wishlistItem.upsert({
          where: { userId_productId: { userId: session.id, productId: product.id } },
          create: { userId: session.id, productId: product.id },
          update: {},
        });
      } else {
        const existing = await prisma.wishlistItem.findUnique({
          where: { userId_productId: { userId: session.id, productId: product.id } },
          select: { id: true },
        });
        if (existing) await prisma.wishlistItem.delete({ where: { id: existing.id } });
        else {
          await prisma.wishlistItem.create({ data: { userId: session.id, productId: product.id } });
        }
      }
    }

    const ids = await wishlistIds(session.id);
    return NextResponse.json({ ids }, { headers: PRIVATE_HEADERS });
  } catch (error) {
    if (isDbConnectionError(error)) {
      return NextResponse.json({ error: OFFLINE_MESSAGE, code: "OFFLINE" }, { status: 503, headers: PRIVATE_HEADERS });
    }
    throw error;
  }
}
