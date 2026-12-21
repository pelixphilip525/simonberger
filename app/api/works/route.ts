import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { cached } from "@/lib/cache";
import { cardListInclude, catalogJoin, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { getSession } from "@/lib/auth";
import { buildWorksOrder, buildWorksWhere, oneParam } from "@/lib/works-query";
import { isDbConnectionError, OFFLINE_MESSAGE } from "@/lib/db-errors";

export const dynamic = "force-dynamic";

/**
 * Lightweight catalog JSON for soft client pagination/filtering —
 * keeps the Works page shell painted while product cards stream in.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const params: Record<string, string> = {};
    url.searchParams.forEach((value, key) => {
      params[key] = value;
    });

    const page = Math.max(1, Number(oneParam(params.page) || 1));
    const pageSize = Math.min(24, Math.max(1, Number(oneParam(params.pageSize) || 12)));
    const collectionSlug = oneParam(params.collection);
    const cookie = request.headers.get("cookie") || "";
    const session = cookie.includes("sb_session=") ? await getSession() : null;

    const catalog = await cached(
      `catalog:api-works:${page}:${pageSize}:${JSON.stringify(params)}`,
      30_000,
      async () => {
        let collectionId: string | null = null;
        let title = "Works";
        let text =
          "Original glass portraits, sculptures, and panels from the studio archive. Listed works can be purchased directly; use Customize to tailor an existing piece.";

        if (collectionSlug) {
          const collection = await prisma.collection.findFirst({
            where: { slug: collectionSlug, published: true },
            select: { id: true, title: true, introduction: true },
          });
          if (!collection) return { missing: true as const };
          collectionId = collection.id;
          title = collection.title;
          text = collection.introduction || text;
        } else {
          const categorySlug = oneParam(params.category);
          if (categorySlug) {
            const category = await prisma.category.findFirst({
              where: { slug: categorySlug },
              select: { name: true, description: true },
            });
            if (category) {
              title = category.name;
              text = category.description || text;
            }
          }
        }

        const where = buildWorksWhere(params, collectionId ? { collections: { some: { collectionId } } } : {});
        if (collectionId) delete where.category;

        const [total, rows, categories] = await Promise.all([
          prisma.product.count({ where }),
          prisma.product.findMany({
            where,
            include: cardListInclude,
            orderBy: buildWorksOrder(oneParam(params.sort)),
            skip: (page - 1) * pageSize,
            take: pageSize,
            ...catalogJoin,
          }),
          prisma.category.findMany({
            orderBy: { sortOrder: "asc" },
            select: { slug: true, name: true },
          }),
        ]);

        return {
          missing: false as const,
          title,
          text,
          total,
          categories,
          cards: rows.map(toCard),
        };
      },
    );

    if (catalog.missing) {
      return NextResponse.json({ error: "Collection not found." }, { status: 404 });
    }

    const products = await withCataloguePricing(catalog.cards, session?.id ?? null);
    const { total, title, text, categories } = catalog;
    const cacheControl = session
      ? "private, no-store"
      : "public, s-maxage=20, stale-while-revalidate=40";

    return NextResponse.json(
      {
        products,
        total,
        pages: Math.max(1, Math.ceil(total / pageSize)),
        page,
        title,
        text,
        categories,
      },
      { headers: { "Cache-Control": cacheControl, Vary: "Cookie" } },
    );
  } catch (error) {
    if (isDbConnectionError(error)) {
      return NextResponse.json({ error: OFFLINE_MESSAGE, code: "OFFLINE" }, { status: 503 });
    }
    throw error;
  }
}
