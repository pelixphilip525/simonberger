import { prisma } from "@/lib/db";
import { cardInclude, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { getSession } from "@/lib/auth";
import { jsonError } from "@/lib/utils";
import { NextResponse } from "next/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const [product, session] = await Promise.all([
    prisma.product.findFirst({ where: { id, published: true }, include: cardInclude }),
    getSession(),
  ]);
  if (!product) return jsonError("Not found.", 404);
  const [card] = await withCataloguePricing([toCard(product)], session?.id ?? null);
  return NextResponse.json(card);
}
