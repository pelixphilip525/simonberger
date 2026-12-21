import { prisma } from "@/lib/db";
import { formatDimensions, isPurchasable } from "@/lib/utils";
import { mediaUrl } from "@/lib/files";

export const cardInclude = {
  category: true,
  images: { orderBy: { sortOrder: "asc" as const } },
};

/** Catalogue cards only need the first image. */
export const cardListInclude = {
  category: true,
  images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
};

/** One SQL round-trip for product + category + images. */
export const catalogJoin = { relationLoadStrategy: "join" as const };

export type Card = {
  id: string;
  slug: string;
  title: string;
  category: string;
  categorySlug: string;
  material: string | null;
  dimensions: string | null;
  priceCents: number | null;
  /** Catalogue-visible promotional percent, when an eligible discount applies. */
  discountPercent: number | null;
  /** Final unit price after the catalogue-visible promotion. */
  discountedPriceCents: number | null;
  maxDiscountPct: number | null;
  minPriceCents: number | null;
  availability: string;
  purchasable: boolean;
  image: string | null;
  imageAlt: string;
  isUnique: boolean;
  year: number | null;
  credit: string | null;
};

type ProductWithRels = {
  id: string;
  slug: string;
  title: string;
  material: string | null;
  widthCm: number | null;
  heightCm: number | null;
  depthCm: number | null;
  priceCents: number | null;
  maxDiscountPct?: number | null;
  minPriceCents?: number | null;
  availability: string;
  isUnique: boolean;
  year: number | null;
  credit: string | null;
  reservedUntil: Date | null;
  category: { name: string; slug: string };
  images: { storageKey: string; alt: string }[];
};

export function toCard(product: ProductWithRels): Card {
  const image = product.images[0];
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    category: product.category.name,
    categorySlug: product.category.slug,
    material: product.material,
    dimensions: formatDimensions(product),
    priceCents: product.priceCents,
    discountPercent: null,
    discountedPriceCents: null,
    maxDiscountPct: product.maxDiscountPct ?? null,
    minPriceCents: product.minPriceCents ?? null,
    availability: product.availability,
    purchasable: isPurchasable(product),
    image: image ? mediaUrl(image.storageKey) : null,
    imageAlt: image?.alt || product.title,
    isUnique: product.isUnique,
    year: product.year,
    credit: product.credit,
  };
}

export async function searchProducts(query: string, take = 8) {
  const q = query.trim();
  if (q.length < 2) return [];
  const rows = await prisma.product.findMany({
    where: {
      published: true,
      availability: { not: "ARCHIVED" },
      OR: [
        { title: { contains: q } },
        { description: { contains: q } },
        { material: { contains: q } },
      ],
    },
    include: cardListInclude,
    take,
    orderBy: [{ featured: "desc" }, { title: "asc" }],
    ...catalogJoin,
  });
  return rows.map(toCard);
}
