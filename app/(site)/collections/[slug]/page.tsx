import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { cardListInclude, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { getSession } from "@/lib/auth";
import { getArchive } from "@/lib/archive";
import { buildWorksOrder, buildWorksWhere, oneParam } from "@/lib/works-query";
import { PageHero } from "@/components/ui";
import { WorksExplorer } from "@/components/works-explorer";
import { ProductGridSkeleton } from "@/components/product-grid-skeleton";
import { ProgressiveImage } from "@/components/progressive-image";
import Link from "next/link";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const collection = await prisma.collection.findUnique({ where: { slug } });
  return { title: collection?.title || "Collection", description: collection?.introduction };
}

function serializeQuery(params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string" && value && key !== "category") query.set(key, value);
  }
  return query.toString();
}

async function CollectionCatalog({
  slug,
  searchParams,
}: {
  slug: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const collection = await prisma.collection.findUnique({ where: { slug } });
  if (!collection || !collection.published) notFound();

  if (collection.kind === "archive") {
    const projects = getArchive().filter((entry) => entry.kind === "public" || entry.kind === "architectural");
    return (
      <>
        <PageHero kicker="Collection" title={collection.title} text={collection.introduction} />
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((entry) => (
            <Link key={entry.slug} href={`/projects/${entry.slug}`} className="block">
              {entry.images[0]?.src ? (
                <ProgressiveImage
                  src={entry.images[0].src}
                  alt={entry.images[0].alt || entry.title}
                  className="aspect-[4/3] w-full object-cover"
                  loading="lazy"
                />
              ) : null}
              <h2 className="mt-3 font-serif text-2xl">{entry.title}</h2>
              <p className="text-xs text-stone">{[entry.year, entry.credit].filter(Boolean).join(" · ")}</p>
            </Link>
          ))}
        </div>
      </>
    );
  }

  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { slug: true, name: true },
  });
  const where = buildWorksWhere(query, {
    collections: { some: { collectionId: collection.id } },
  });
  delete where.category;

  const page = Math.max(1, Number(oneParam(query.page) || 1));
  const [total, products, session] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: cardListInclude,
      orderBy: buildWorksOrder(oneParam(query.sort)),
      skip: (page - 1) * 12,
      take: 12,
    }),
    getSession(),
  ]);
  const pages = Math.max(1, Math.ceil(total / 12));
  const pricedProducts = await withCataloguePricing(products.map(toCard), session?.id ?? null);

  return (
    <WorksExplorer
      base={`/collections/${collection.slug}`}
      collectionSlug={collection.slug}
      categories={categories}
      hideCategory
      initial={{
        products: pricedProducts,
        total,
        pages,
        page,
        title: collection.title,
        text: collection.introduction || "",
        query: serializeQuery(query),
      }}
    />
  );
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const collection = await prisma.collection.findUnique({
    where: { slug },
    select: { title: true, introduction: true, published: true },
  });
  if (!collection || !collection.published) notFound();

  return (
    <div className="works-page mx-auto max-w-page px-page-x">
      <Suspense
        fallback={
          <>
            <PageHero kicker="Collection" title={collection.title} text={collection.introduction} />
            <div className="works-filter works-filter--loading" aria-hidden />
            <ProductGridSkeleton count={8} />
          </>
        }
      >
        <CollectionCatalog slug={slug} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
