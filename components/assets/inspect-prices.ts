import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const products = await prisma.product.findMany({
    where: { priceCents: { not: null } },
    select: { slug: true, title: true, priceCents: true, published: true, availability: true },
    orderBy: { priceCents: "desc" },
  });
  console.log("priced products", products.length);
  for (const p of products.slice(0, 40)) {
    console.log(`${(p.priceCents! / 100).toFixed(0).padStart(8)}  ${p.slug}  (${p.availability})`);
  }
  const agg = await prisma.product.aggregate({
    where: { priceCents: { not: null } },
    _count: true,
    _min: { priceCents: true },
    _max: { priceCents: true },
    _avg: { priceCents: true },
  });
  console.log("agg", agg);
  console.log("null price", await prisma.product.count({ where: { priceCents: null } }));
  console.log("total products", await prisma.product.count());

  try {
    const rules = await prisma.$queryRaw<
      { version: number; status: string; rulesJson: unknown }[]
    >`SELECT version, status, "rulesJson" FROM "CommissionPricingRuleSet" ORDER BY "createdAt" DESC LIMIT 1`;
    if (rules[0]) {
      const json = rules[0].rulesJson as { baseMatrix?: Record<string, Record<string, { minCents: number; maxCents: number }>> };
      console.log("commission rules version", rules[0].version, rules[0].status);
      console.log("framed_portrait", json.baseMatrix?.framed_portrait);
      console.log("glass_sculpture", json.baseMatrix?.glass_sculpture);
    } else {
      console.log("no commission rules in DB");
    }
  } catch (e) {
    console.log("rules err", e instanceof Error ? e.message : e);
  }

  const shipping = await prisma.shippingMethod.findMany();
  console.log("shipping methods", shipping);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
