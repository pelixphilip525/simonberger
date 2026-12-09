import type { Prisma } from "@prisma/client";

export function oneParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export function buildWorksOrder(sort: string): Prisma.ProductOrderByWithRelationInput[] {
  if (sort === "title") return [{ title: "asc" }];
  if (sort === "year") return [{ year: "desc" }];
  if (sort === "price-asc") return [{ priceCents: { sort: "asc", nulls: "last" } }];
  if (sort === "price-desc") return [{ priceCents: { sort: "desc", nulls: "last" } }];
  return [{ featured: "desc" }, { sortOrder: "asc" }];
}

export function buildWorksWhere(
  params: Record<string, string | string[] | undefined>,
  extras: Prisma.ProductWhereInput = {},
): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {
    published: true,
    availability: { not: "ARCHIVED" },
    ...extras,
  };

  const q = oneParam(params.q);
  const category = oneParam(params.category);
  const availability = oneParam(params.availability);
  const size = oneParam(params.size);

  if (q) {
    where.OR = [{ title: { contains: q } }, { description: { contains: q } }, { material: { contains: q } }];
  }
  if (category) where.category = { slug: category };
  if (availability) where.availability = availability;
  if (size === "known") where.widthCm = { not: null };
  if (size === "unknown") where.widthCm = null;
  if (size === "small") where.AND = [{ widthCm: { lte: 50 } }, { heightCm: { lte: 50 } }, { depthCm: { lte: 50 } }];
  if (size === "medium") {
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []),
      { OR: [{ widthCm: { lte: 100 } }, { heightCm: { lte: 100 } }, { depthCm: { lte: 100 } }] },
    ];
  }
  if (size === "large") {
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []),
      { OR: [{ widthCm: { gt: 100 } }, { heightCm: { gt: 100 } }, { depthCm: { gt: 100 } }] },
    ];
  }

  return where;
}
