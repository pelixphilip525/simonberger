import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { cardInclude, toCard } from "@/lib/catalog";
import { getArchive } from "@/lib/archive";
import { buildWorksOrder, buildWorksWhere } from "@/lib/works-query";
import { PageHero } from "@/components/ui";
import { ProductGrid } from "@/components/product-card";
import { WorksToolbar } from "@/components/works-toolbar";
import Link from "next/link";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const collection = await prisma.collection.findUnique({ where: { slug } });
  return { title: collection?.title || "Collection", description: collection?.introduction };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const collection = await prisma.collection.findUnique({ where: { slug } });
  if (!collection || !collection.published) notFound();

  if (collection.kind === "archive") {
    const projects = getArchive().filter((entry) => entry.kind === "public" || entry.kind === "architectural");
    return (
      <div className="works-page mx-auto max-w-page px-page-x">
        <PageHero kicker="Collection" title={collection.title} text={collection.introduction} />
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((entry) => (
            <Link key={entry.slug} href={`/projects/${entry.slug}`} className="block">
              <img src={entry.images[0]?.src} alt={entry.images[0]?.alt || entry.title} className="aspect-[4/3] w-full object-cover" />
              <h2 className="mt-3 font-serif text-2xl">{entry.title}</h2>
              <p className="text-xs text-stone">{[entry.year, entry.credit].filter(Boolean).join(" · ")}</p>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });
  const where = buildWorksWhere(query, {
    collections: { some: { collectionId: collection.id } },
  });
  // Collection already scopes the set — ignore a conflicting category query param.
  delete where.category;

  const products = await prisma.product.findMany({
    where,
    include: cardInclude,
    orderBy: buildWorksOrder(Array.isArray(query.sort) ? query.sort[0] || "" : query.sort || ""),
  });

  return (
    <div className="works-page mx-auto max-w-page px-page-x">
      <PageHero kicker="Collection" title={collection.title} text={collection.introduction} />
      <Suspense fallback={<div className="works-filter works-filter--loading" aria-hidden />}>
        <WorksToolbar
          categories={categories}
          base={`/collections/${collection.slug}`}
          resultCount={products.length}
          hideCategory
        />
      </Suspense>
      {products.length === 0 ? (
        <p className="border border-line bg-white px-6 py-16 text-center text-stone">No works match these filters.</p>
      ) : (
        <ProductGrid products={products.map(toCard)} />
      )}
    </div>
  );
}
