import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { cn, formatUsd } from "@/lib/utils";
import { mediaUrl } from "@/lib/files";
import { Icon } from "@/components/icons";
import { WorksFilters } from "@/components/admin/works-filters";
import { EmptyState, Pill, btnPrimary, humanize, type Tone } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Works" };

function availabilityTone(availability: string): Tone {
  if (availability === "AVAILABLE") return "success";
  if (availability === "SOLD") return "danger";
  if (availability === "RESERVED") return "attention";
  return "attention";
}

function statusLabel(availability: string) {
  if (availability === "ON_REQUEST") return "On request";
  return humanize(availability);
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

  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });

  const where = {
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { slug: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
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

  const products = await prisma.product.findMany({
    where,
    orderBy,
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  const countLabel = `${products.length} ${products.length === 1 ? "work" : "works"}`;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 max-w-2xl">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-teal">Catalog</p>
          <h1 className="mt-2 font-serif text-4xl leading-[1.1] tracking-[-0.02em] md:text-5xl">Works</h1>
          <p className="mt-3 text-sm leading-relaxed text-stone">
            Every artwork in the catalogue. Unpublished works are hidden from the website.
          </p>
        </div>
        <Link href="/admin/products/new" className={cn(btnPrimary, "shrink-0 rounded-md sm:mt-8")}>
          <Icon name="plus" className="h-4 w-4" />
          New work
        </Link>
      </header>

      <Suspense fallback={<div className="h-11 animate-pulse rounded-lg bg-sand/60" />}>
        <WorksFilters categories={categories} />
      </Suspense>

      <section className="min-w-0 overflow-hidden rounded-xl border border-line bg-card">
        <div className="border-b border-line px-5 py-3.5">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-stone">{countLabel}</p>
        </div>

        {products.length === 0 ? (
          <EmptyState
            title={q || status || categoryId ? "No matching works" : "No works yet"}
            text={
              q || status || categoryId
                ? "Try a different search or clear the filters."
                : "Add your first work to start building the catalogue."
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {products.map((product) => {
              const image = product.images[0];
              return (
                <li key={product.id}>
                  <Link
                    href={`/admin/products/${product.id}`}
                    prefetch={false}
                    className="group flex items-center gap-4 px-5 py-4 transition hover:bg-ivory/70"
                  >
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-sand sm:h-16 sm:w-16">
                      {image ? (
                        <img
                          src={mediaUrl(image.storageKey)}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <Icon name="image" className="h-5 w-5 text-stone" />
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                          <p className="font-serif text-xl leading-none tracking-[-0.01em] text-ink sm:text-[1.35rem]">
                            {product.title}
                          </p>
                          <span className="hidden text-line sm:inline" aria-hidden>
                            |
                          </span>
                          <p className="hidden text-sm text-stone sm:inline">{product.category.name}</p>
                          <span className="hidden text-line sm:inline" aria-hidden>
                            |
                          </span>
                          <p className="hidden text-sm tabular-nums text-stone sm:inline">
                            {formatUsd(product.priceCents)}
                          </p>
                        </div>
                        <p className="mt-1.5 text-sm text-stone sm:hidden">
                          {product.category.name}
                          <span className="mx-2 text-line" aria-hidden>
                            |
                          </span>
                          {formatUsd(product.priceCents)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-5">
                        <div className="flex min-w-[6.75rem] flex-col items-end gap-1 sm:min-w-[7.5rem]">
                          <Pill tone={availabilityTone(product.availability)} className="rounded-full px-2.5">
                            {statusLabel(product.availability)}
                          </Pill>
                          {!product.published && (
                            <Pill tone="muted" className="rounded-full px-2.5">
                              Hidden
                            </Pill>
                          )}
                        </div>
                        <span className="w-12 text-right text-sm text-stone transition group-hover:text-teal">
                          Edit →
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
