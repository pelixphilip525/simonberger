import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { cardInclude, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { getSession } from "@/lib/auth";
import { jsonError } from "@/lib/utils";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const [product, session] = await Promise.all([
    prisma.product.findFirst({
      where: { slug, published: true },
      include: cardInclude,
    }),
    getSession(),
  ]);
  if (!product) return jsonError("Not found.", 404);
  const [card] = await withCataloguePricing([toCard(product)], session?.id ?? null);
  return NextResponse.json({ ...card, description: product.description });
}
