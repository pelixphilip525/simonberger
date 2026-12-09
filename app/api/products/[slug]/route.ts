import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { cardInclude, toCard } from "@/lib/catalog";
import { jsonError } from "@/lib/utils";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const product = await prisma.product.findFirst({
    where: { slug, published: true },
    include: cardInclude,
  });
  if (!product) return jsonError("Not found.", 404);
  return NextResponse.json({ ...toCard(product), description: product.description });
}
