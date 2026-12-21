import { Suspense } from "react";
import { cached } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { releaseExpiredReservations } from "@/lib/checkout";
import { cardListInclude, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { getSession } from "@/lib/auth";
import { buildWorksOrder, buildWorksWhere, oneParam } from "@/lib/works-query";
import { PageHero } from "@/components/ui";
import { WorksExplorer } from "@/components/works-explorer";
import { ProductGridSkeleton } from "@/components/product-grid-skeleton";

export const dynamic = "force-dynamic";

export const metadata = { title: "Works" };

const defaultIntro =
  "Original glass portraits, sculptures, and panels from the studio archive. Listed works can be purchased directly; use Customize to tailor an existing piece.";

function getWorksCatalog(params: Record<string, string | string[] | undefined>, page: number) {
  const key = `catalog:works:${page}:${JSON.stringify(params)}`;
  return cached(key, 30_000, async () => {
    const where = buildWorksWhere(params);
    const orderBy = buildWorksOrder(oneParam(params.sort));
    const [total, rows, categories] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({ where, include: cardListInclude, orderBy, skip: (page - 1) * 12, take: 12 }),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        select: { slug: true, name: true, description: true },
      }),
    ]);
    return { total, rows, categories };
  });
}

function serializeQuery(params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string" && value) query.set(key, value);
  }
  return query.toString();
}

async function WorksBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await releaseExpiredReservations();
  const params = await searchParams;
  const page = Math.max(1, Number(oneParam(params.page) || 1));
  const [{ total, rows, categories }, session] = await Promise.all([
    getWorksCatalog(params, page),
    getSession(),
  ]);
  const pages = Math.max(1, Math.ceil(total / 12));
  const categorySlug = oneParam(params.category);
  const activeCategory = categories.find((item) => item.slug === categorySlug);
  const title = activeCategory?.name || "Works";
  const text = activeCategory?.description || defaultIntro;
  const products = await withCataloguePricing(rows.map(toCard), session?.id ?? null);

  return (
    <WorksExplorer
      categories={categories}
      initial={{
        products,
        total,
        pages,
        page,
        title,
        text,
        query: serializeQuery(params),
      }}
    />
  );
}

function WorksFallback() {
  return (
    <>
      <PageHero kicker="Collection" title="Works" text={defaultIntro} />
      <div className="works-filter works-filter--loading" aria-hidden />
      <ProductGridSkeleton count={8} />
    </>
  );
}

export default function WorksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="works-page mx-auto max-w-page px-page-x">
      <Suspense fallback={<WorksFallback />}>
        <WorksBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
