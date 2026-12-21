import { prisma } from "../lib/db";

async function time<T>(label: string, fn: () => Promise<T>) {
  const t0 = Date.now();
  const result = await fn();
  console.log(`${label}: ${Date.now() - t0}ms`);
  return result;
}

async function main() {
  await time("connect+select1", () => prisma.$queryRaw`SELECT 1 as ok`);
  await time("select1-warm", () => prisma.$queryRaw`SELECT 1 as ok`);
  await time("select1-warm2", () => prisma.$queryRaw`SELECT 1 as ok`);

  const indexes = await prisma.$queryRaw<{ indexname: string; indexdef: string }[]>`
    SELECT indexname, indexdef
    FROM pg_indexes
    WHERE tablename = 'Product'
    ORDER BY indexname
  `;
  console.log("PRODUCT INDEXES");
  for (const row of indexes) console.log(`${row.indexname} | ${row.indexdef}`);

  const jupiter = await time("jupiter-find", () =>
    prisma.product.findFirst({
      where: { slug: "jupiter", published: true },
      include: { category: true, images: { orderBy: { sortOrder: "asc" } } },
    }),
  );
  console.log("jupiter images", jupiter?.images?.length, "categoryId", jupiter?.categoryId);

  if (jupiter) {
    await time("related", () =>
      prisma.product.findMany({
        where: { published: true, categoryId: jupiter.categoryId, NOT: { id: jupiter.id } },
        include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
        take: 4,
      }),
    );
  }

  await time("works-count", () =>
    prisma.product.count({ where: { published: true, availability: { not: "ARCHIVED" } } }),
  );
  await time("works-list", () =>
    prisma.product.findMany({
      where: { published: true, availability: { not: "ARCHIVED" } },
      include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }],
      take: 12,
    }),
  );
  await time("categories", () =>
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { slug: true, name: true, description: true },
    }),
  );
  await time("settings", () => prisma.siteSetting.findMany());
  await time("promos", () =>
    prisma.promotion.findMany({
      where: { status: { in: ["SCHEDULED", "ACTIVE"] } },
      include: { products: true },
    }),
  );

  const plans: Array<[string, string]> = [
    [
      "WORKS LIST",
      `EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
       SELECT p.id FROM "Product" p
       WHERE p.published = true AND p.availability <> 'ARCHIVED'
       ORDER BY p.featured DESC, p."sortOrder" ASC
       LIMIT 12`,
    ],
    [
      "JUPITER",
      `EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
       SELECT p.id FROM "Product" p
       WHERE p.slug = 'jupiter' AND p.published = true
       LIMIT 1`,
    ],
    [
      "RELATED",
      `EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
       SELECT p.id FROM "Product" p
       WHERE p.published = true
         AND p."categoryId" = (SELECT "categoryId" FROM "Product" WHERE slug = 'jupiter')
       ORDER BY p.featured DESC, p."sortOrder" ASC
       LIMIT 4`,
    ],
    [
      "CATEGORY FILTER",
      `EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
       SELECT p.id FROM "Product" p
       JOIN "Category" c ON c.id = p."categoryId"
       WHERE p.published = true AND p.availability <> 'ARCHIVED' AND c.slug = 'portraits'
       ORDER BY p.featured DESC, p."sortOrder" ASC
       LIMIT 12`,
    ],
  ];

  for (const [label, sql] of plans) {
    const rows = await prisma.$queryRawUnsafe<Array<Record<string, string>>>(sql);
    console.log(`EXPLAIN ${label}`);
    for (const row of rows) console.log(row["QUERY PLAN"]);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
