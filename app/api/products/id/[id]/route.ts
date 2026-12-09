import { prisma } from "@/lib/db";
import { cardInclude, toCard } from "@/lib/catalog";
import { jsonError } from "@/lib/utils";
import { NextResponse } from "next/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const product = await prisma.product.findFirst({ where: { id, published: true }, include: cardInclude });
  if (!product) return jsonError("Not found.", 404);
  return NextResponse.json(toCard(product));
}
