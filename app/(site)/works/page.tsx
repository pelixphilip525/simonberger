import { Suspense } from "react";
import Link from "next/link";
import { cached } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { releaseExpiredReservations } from "@/lib/checkout";
import { cardInclude, toCard } from "@/lib/catalog";
import { buildWorksOrder, buildWorksWhere, oneParam } from "@/lib/works-query";
import { ProductGrid } from "@/components/product-card";
import { PageHero } from "@/components/ui";
import { WorksToolbar } from "@/components/works-toolbar";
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
      prisma.product.findMany({ where, include: cardInclude, orderBy, skip: (page - 1) * 12, take: 12 }),
      prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);
    return { total, rows, categories };
  });
}

async function WorksCatalog({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await releaseExpiredReservations();
  const params = await searchParams;
  const page = Math.max(1, Number(oneParam(params.page) || 1));
  const { total, rows, categories } = await getWorksCatalog(params, page);
  const pages = Math.max(1, Math.ceil(total / 12));
  const categorySlug = oneParam(params.category);
  const activeCategory = categories.find((item) => item.slug === categorySlug);
  const title = activeCategory?.name || "Works";
  const text = activeCategory?.description || defaultIntro;

  return (
    <>
      <PageHero kicker="Collection" title={title} text={text} />
      <Suspense fallback={<div className="works-filter works-filter--loading" aria-hidden />}>
        <WorksToolbar categories={categories} resultCount={total} />
      </Suspense>
      <ProductGrid products={rows.map(toCard)} />
      {pages > 1 && (
        <nav className="works-pagination" aria-label="Pagination">
          {Array.from({ length: pages }, (_, index) => {
            const query = new URLSearchParams();
            for (const [key, value] of Object.entries(params)) {
              if (typeof value === "string" && key !== "page") query.set(key, value);
            }
            query.set("page", String(index + 1));
            const current = page === index + 1;
            return (
              <Link
                key={index}
                href={`/works?${query}`}
                className={current ? "works-pagination__btn is-active" : "works-pagination__btn"}
                aria-current={current ? "page" : undefined}
              >
                {index + 1}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}

function WorksFallback() {
  return (
    <>
      <PageHero kicker="Collection" title="Works" text={defaultIntro} />
      <div className="works-filter works-filter--loading" aria-hidden />
      <div className="page-transition-skeleton__grid" aria-hidden>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="page-transition-skeleton__card">
            <div className="page-transition-skeleton__media" />
            <span className="page-transition-skeleton__line page-transition-skeleton__line--title" />
            <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
          </div>
        ))}
      </div>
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
        <WorksCatalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
