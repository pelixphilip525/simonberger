import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const rows = await prisma.product.findMany({
    select: {
      slug: true,
      title: true,
      availability: true,
      featured: true,
      published: true,
      sortOrder: true,
      priceCents: true,
    },
    orderBy: { sortOrder: "asc" },
  });
  console.log(JSON.stringify(rows, null, 2));
  console.log(
    "count",
    rows.length,
    "sold",
    rows.filter((row) => row.availability === "SOLD").length,
    "featured",
    rows.filter((row) => row.featured).length,
    "published",
    rows.filter((row) => row.published).length,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
