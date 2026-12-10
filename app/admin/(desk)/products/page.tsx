import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatUsd } from "@/lib/utils";
import { mediaUrl } from "@/lib/files";
import { Icon } from "@/components/icons";
import { WorksFilters } from "@/components/admin/works-filters";
import { ArtworkStatus } from "@/components/admin/artwork-status";
import { ArtworkActionsMenu } from "@/components/admin/artwork-actions-menu";

export const dynamic = "force-dynamic";
export const metadata = { title: "Works" };

const SERIF = "font-[family-name:var(--font-gallery-serif),Georgia,serif]";
const SANS = "font-[family-name:var(--font-gallery-sans),Arial,sans-serif]";

function categoryIcon(name: string): "image" | "cube" | "panelTop" | "building2" {
  const lower = name.toLowerCase();
  if (lower.includes("sculpt")) return "cube";
  if (lower.includes("panel") || lower.includes("glass")) return "panelTop";
  if (lower.includes("install")) return "building2";
  return "image";
}

export default async function ProductsAdmin({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; category?: string; sort?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 120);
  const status = (params.status ?? "").trim();
  const categoryId = (params.category ?? "").trim();
  const sort = (params.sort ?? "title-asc").trim();

  const where = {
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { slug: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
            { id: { contains: q, mode: "insensitive" as const } },
            { category: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
    ...(status === "HIDDEN"
      ? { published: false }
      : status
        ? { availability: status, published: true }
        : {}),
    ...(categoryId ? { categoryId } : {}),
  };

  const orderBy =
    sort === "title-desc"
      ? { title: "desc" as const }
      : sort === "newest"
        ? { createdAt: "desc" as const }
        : sort === "manual"
          ? { sortOrder: "asc" as const }
          : { title: "asc" as const };

  const [categories, totalCount, products] = await Promise.all([
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.product.count(),
    prisma.product.findMany({
      where,
      orderBy,
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
      },
    }),
  ]);

  const hasFilters = Boolean(q || status || categoryId);
  const countLabel = hasFilters
    ? `${products.length} of ${totalCount} ${totalCount === 1 ? "work" : "works"}`
    : `${products.length} ${products.length === 1 ? "work" : "works"}`;

  return (
    <div className="mx-auto w-full max-w-[1440px] box-border">
      {/* Two-part Page Header */}
      <header className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between xl:gap-8">
        <div className="min-w-0">
          <div className="flex items-center gap-4">
            <p className={`${SANS} text-[11px] font-semibold uppercase leading-[1.5] tracking-[2px] text-[#103F38]`}>
              Catalog
            </p>
            <span className="h-px w-[72px] bg-[#C8C3B9]" aria-hidden />
          </div>
          <h1
            className={`mt-[14px] mb-[10px] ${SERIF} text-[clamp(36px,4vw,56px)] font-medium leading-[1.1] tracking-[-1.2px] text-[#171917]`}
          >
            Works
          </h1>
          <p className={`max-w-[640px] ${SANS} text-[15px] font-normal leading-[1.65] text-[#62645F]`}>
            Every artwork in the catalogue. Unpublished works are hidden from the website.
          </p>
        </div>

        <div className="shrink-0">
          <Suspense fallback={<div className="h-[48px] w-full animate-pulse rounded-[10px] bg-[#EAE6E1] sm:w-[620px]" />}>
            <WorksFilters categories={categories} />
          </Suspense>
        </div>
      </header>

      {/* Unified Catalogue Container */}
      <section
        aria-label="Artwork catalogue"
        className="mt-8 w-full min-w-0 overflow-hidden rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] shadow-[0_4px_20px_rgba(36,30,23,0.035)]"
      >
        {/* Count Header */}
        <div className="flex min-h-[54px] flex-wrap items-center justify-between gap-3 border-b border-[#DEDAD4] px-4 py-4 sm:px-6">
          <p className={`${SANS} text-[12px] font-semibold uppercase tracking-[1.2px] text-[#171917]`}>
            {countLabel}
          </p>
          {hasFilters && (
            <Link
              href="/admin/products"
              className={`${SANS} text-[13px] font-medium text-[#103F38] transition hover:underline`}
            >
              Clear filters
            </Link>
          )}
        </div>

        {/* Empty / No-results / Catalogue Rows */}
        {totalCount === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E9EDE6] text-[#103F38]">
              <Icon name="image" className="h-8 w-8" />
            </div>
            <h2 className={`mt-5 ${SERIF} text-[30px] font-medium leading-[1.2] text-[#171917]`}>
              Your catalogue begins here
            </h2>
            <p className={`mt-2 max-w-[400px] ${SANS} text-[14px] leading-[1.6] text-[#62645F]`}>
              Add your first artwork to begin organizing the studio&apos;s collection.
            </p>
            <Link
              href="/admin/products/new"
              className={`mt-6 inline-flex h-[48px] min-w-[144px] items-center justify-center gap-2.5 rounded-[10px] bg-[#103F38] px-5 ${SANS} text-[14px] font-semibold text-white transition-colors duration-180 hover:bg-[#185349] active:bg-[#0B302A]`}
            >
              <Icon name="plus" className="h-5 w-5" />
              <span>New work</span>
            </Link>
          </div>
        ) : products.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[#E9EDE6] text-[#103F38]">
              <Icon name="search" className="h-7 w-7" />
            </div>
            <h2 className={`mt-5 ${SERIF} text-[26px] font-medium leading-[1.2] text-[#171917]`}>
              No matching artworks
            </h2>
            <p className={`mt-2 max-w-[380px] ${SANS} text-[14px] leading-[1.6] text-[#62645F]`}>
              Try another search term or adjust your filters.
            </p>
            <Link
              href="/admin/products"
              className={`mt-6 inline-flex h-[44px] items-center justify-center rounded-[10px] border border-[#D7D2CC] bg-transparent px-5 ${SANS} text-[14px] font-medium text-[#454945] transition-colors duration-180 hover:border-[#103F38] hover:bg-[#E9EDE6] hover:text-[#103F38]`}
            >
              Clear filters
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-[#DEDAD4]">
            {products.map((product) => {
              const image = product.images[0];
              const catIcon = categoryIcon(product.category.name);
              const priceLabel = formatUsd(product.priceCents);
              const hasPrice = product.priceCents != null;

              return (
                <li
                  key={product.id}
                  className="transition-colors duration-150 focus-within:bg-[#F0F2EC] hover:bg-[#F0F2EC]"
                >
                  {/* Desktop 6-column aligned grid (lg+) */}
                  <div className="hidden min-h-[96px] items-center gap-x-5 px-6 py-3 lg:grid lg:grid-cols-[minmax(220px,1.6fr)_minmax(130px,0.9fr)_minmax(150px,1fr)_minmax(140px,0.85fr)_92px_44px]">
                    {/* Column 1: Thumbnail + Title */}
                    <div className="flex min-w-0 items-center gap-4">
                      <Link
                        href={`/admin/products/${product.id}`}
                        prefetch={false}
                        className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[#DEDAD4] bg-[#EAE6E1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]"
                      >
                        {image ? (
                          <img
                            src={mediaUrl(image.storageKey)}
                            alt={product.title}
                            className="block h-full w-full object-contain object-center"
                            loading="lazy"
                          />
                        ) : (
                          <Icon name="image" className="h-6 w-6 text-[#62645F]" />
                        )}
                      </Link>
                      <Link
                        href={`/admin/products/${product.id}`}
                        prefetch={false}
                        className={`min-w-0 break-words ${SERIF} text-[22px] xl:text-[24px] font-medium leading-[1.25] tracking-[-0.3px] text-[#171917] transition-colors duration-150 hover:text-[#103F38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]`}
                      >
                        {product.title}
                      </Link>
                    </div>

                    {/* Column 2: Category */}
                    <div className={`flex min-w-0 items-center gap-2 ${SANS} text-[14px] font-normal leading-[1.5] text-[#454945]`}>
                      <Icon name={catIcon} className="h-[18px] w-[18px] shrink-0 text-[#62645F]" />
                      <span className="truncate">{product.category.name}</span>
                    </div>

                    {/* Column 3: Price */}
                    <div
                      className={`flex min-w-0 items-center gap-2 ${SANS} text-[14px] font-medium leading-[1.5] tabular-nums ${
                        hasPrice ? "text-[#171917]" : "text-[#62645F]"
                      }`}
                    >
                      <Icon name="tag" className="h-[18px] w-[18px] shrink-0 text-[#62645F]" />
                      <span className="truncate">{priceLabel}</span>
                    </div>

                    {/* Column 4: Availability & Publication Status */}
                    <div className="flex min-w-0 items-center">
                      <ArtworkStatus availability={product.availability} published={product.published} />
                    </div>

                    {/* Column 5: Edit button */}
                    <div className="flex justify-end">
                      <Link
                        href={`/admin/products/${product.id}`}
                        prefetch={false}
                        className={`inline-flex h-[42px] w-[92px] items-center justify-center gap-2 rounded-[8px] border border-[#D7D2CC] bg-transparent px-3 ${SANS} text-[14px] font-medium text-[#454945] transition-colors duration-180 hover:border-[#103F38] hover:bg-[#E9EDE6] hover:text-[#103F38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]`}
                      >
                        <Icon name="pen" className="h-[17px] w-[17px] shrink-0" />
                        <span>Edit</span>
                      </Link>
                    </div>

                    {/* Column 6: Additional actions menu */}
                    <div className="flex justify-end">
                      <ArtworkActionsMenu
                        id={product.id}
                        slug={product.slug}
                        title={product.title}
                        published={product.published}
                      />
                    </div>
                  </div>

                  {/* Tablet & Mobile stacked card layout (< lg) */}
                  <div className="flex flex-col gap-3 p-4 sm:px-5 sm:py-4 lg:hidden">
                    {/* Top row: Thumbnail + Title & Category */}
                    <div className="flex items-center gap-4">
                      <Link
                        href={`/admin/products/${product.id}`}
                        prefetch={false}
                        className="flex h-[64px] w-[64px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[#DEDAD4] bg-[#EAE6E1]"
                      >
                        {image ? (
                          <img
                            src={mediaUrl(image.storageKey)}
                            alt={product.title}
                            className="block h-full w-full object-contain object-center"
                            loading="lazy"
                          />
                        ) : (
                          <Icon name="image" className="h-5 w-5 text-[#62645F]" />
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/admin/products/${product.id}`}
                          prefetch={false}
                          className={`block break-words ${SERIF} text-[22px] font-medium leading-[1.25] tracking-[-0.3px] text-[#171917] transition hover:text-[#103F38]`}
                        >
                          {product.title}
                        </Link>
                        <p className={`mt-1 inline-flex items-center gap-1.5 ${SANS} text-[13.5px] text-[#454945]`}>
                          <Icon name={catIcon} className="h-4 w-4 shrink-0 text-[#62645F]" />
                          <span>{product.category.name}</span>
                        </p>
                      </div>
                    </div>

                    {/* Second row: Price & Availability Status */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 ${SANS} text-[14px] font-medium tabular-nums ${
                          hasPrice ? "text-[#171917]" : "text-[#62645F]"
                        }`}
                      >
                        <Icon name="tag" className="h-4 w-4 shrink-0 text-[#62645F]" />
                        <span>{priceLabel}</span>
                      </span>
                      <ArtworkStatus availability={product.availability} published={product.published} />
                    </div>

                    {/* Bottom row: Edit button + Actions menu */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link
                        href={`/admin/products/${product.id}`}
                        prefetch={false}
                        className={`inline-flex h-[44px] flex-1 items-center justify-center gap-2 rounded-[8px] border border-[#D7D2CC] bg-transparent px-4 ${SANS} text-[14px] font-medium text-[#454945] transition-colors duration-180 hover:border-[#103F38] hover:bg-[#E9EDE6] hover:text-[#103F38]`}
                      >
                        <Icon name="pen" className="h-[17px] w-[17px] shrink-0" />
                        <span>Edit</span>
                      </Link>
                      <ArtworkActionsMenu
                        id={product.id}
                        slug={product.slug}
                        title={product.title}
                        published={product.published}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
