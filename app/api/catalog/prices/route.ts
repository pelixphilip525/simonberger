import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { cardListInclude, catalogJoin, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { getSession } from "@/lib/auth";
import { jsonError } from "@/lib/utils";
import { isDbConnectionError, OFFLINE_MESSAGE } from "@/lib/db-errors";

export const dynamic = "force-dynamic";

/** Personalized catalogue prices for the signed-in collector. Never shared-cached. */
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Sign in required.", 401);
    const body = (await request.json().catch(() => null)) as { ids?: unknown } | null;
    const ids = Array.isArray(body?.ids) ? body.ids.filter((id): id is string => typeof id === "string").slice(0, 24) : [];
    if (!ids.length) return NextResponse.json({ products: [] });

    const rows = await prisma.product.findMany({
      where: { id: { in: ids }, published: true },
      include: cardListInclude,
      ...catalogJoin,
    });
    const priced = await withCataloguePricing(rows.map(toCard), session.id);
    const byId = new Map(priced.map((card) => [card.id, card]));
    return NextResponse.json(
      { products: ids.map((id) => byId.get(id)).filter(Boolean) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (isDbConnectionError(error)) {
      return NextResponse.json({ error: OFFLINE_MESSAGE, code: "OFFLINE" }, { status: 503 });
    }
    throw error;
  }
}
