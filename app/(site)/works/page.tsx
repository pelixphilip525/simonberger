import { Suspense } from "react";
import { cached } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { cardListInclude, catalogJoin, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { buildWorksOrder, buildWorksWhere } from "@/lib/works-query";
import { WorksExplorer } from "@/components/works-explorer";
import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export const revalidate = 30;
export const preferredRegion = "sin1";

export const metadata = { title: "Works" };

function getDefaultWorksCatalog() {
  return cached("catalog:works:1:{}", 30_000, async () => {
    const where = buildWorksWhere({});
    const orderBy = buildWorksOrder("");
    const [total, rows, categories] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({ where, include: cardListInclude, orderBy, take: 12, ...catalogJoin }),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        select: { slug: true, name: true, description: true },
      }),
    ]);
    return { total, rows, categories };
  });
}

async function WorksBody() {
  const { total, rows, categories } = await getDefaultWorksCatalog();
  const pages = Math.max(1, Math.ceil(total / 12));
  const products = await withCataloguePricing(rows.map(toCard), null);

  return (
    <WorksExplorer
      categories={categories}
      initial={{
        products,
        total,
        pages,
        page: 1,
        title: "Works",
        text: "Original glass portraits, sculptures, and panels from the studio archive. Listed works can be purchased directly; use Customize to tailor an existing piece.",
        query: "",
      }}
    />
  );
}

export default function WorksPage() {
  return (
    <div className="works-page mx-auto max-w-page px-page-x">
      <Suspense
        fallback={
          <PageTransitionSkeleton
            kicker="Collection"
            title="Works"
            lede="Original glass portraits, sculptures, and panels from the studio archive."
            variant="catalog"
          />
        }
      >
        <WorksBody />
      </Suspense>
    </div>
  );
}
