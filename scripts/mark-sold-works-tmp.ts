import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SOLD_SLUGS = [
  "vulcanus",
  "cat",
  "untitled-y7n5",
  "sphere",
  "half-sphere",
  "untitled-567",
  "portrait-de-femme",
  "mariam-kamara",
  "zaha-hadid",
  "untitled-hofa-01",
];

async function main() {
  const result = await prisma.product.updateMany({
    where: { slug: { in: SOLD_SLUGS } },
    data: { availability: "SOLD", reservedOrderId: null, reservedUntil: null },
  });
  const sold = await prisma.product.findMany({
    where: { availability: "SOLD" },
    select: { slug: true, title: true, sortOrder: true },
    orderBy: { sortOrder: "asc" },
  });
  const home = await prisma.product.findMany({
    where: { published: true, availability: { not: "ARCHIVED" } },
    select: { slug: true, availability: true },
    orderBy: { sortOrder: "asc" },
    take: 8,
  });
  console.log("updated", result.count);
  console.log("sold", sold.length, sold.map((row) => row.slug).join(", "));
  console.log(
    "home",
    home.map((row) => `${row.slug}:${row.availability}`).join(", "),
    "soldOnHome",
    home.filter((row) => row.availability === "SOLD").length,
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
