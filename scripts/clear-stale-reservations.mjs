import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const reserved = await prisma.product.findMany({
  where: { reservedUntil: { not: null } },
  select: {
    id: true,
    slug: true,
    title: true,
    priceCents: true,
    availability: true,
    reservedUntil: true,
    reservedOrderId: true,
  },
});
console.log("Before:", JSON.stringify(reserved, null, 2));

const cleared = await prisma.product.updateMany({
  where: {
    OR: [
      { reservedUntil: { lt: new Date() } },
      {
        reservedOrderId: { not: null },
        availability: { in: ["AVAILABLE", "ON_REQUEST"] },
      },
    ],
  },
  data: { reservedUntil: null, reservedOrderId: null },
});
console.log("Cleared count:", cleared.count);

const after = await prisma.product.findMany({
  where: { slug: { in: ["jupiter", ...reserved.map((r) => r.slug)] } },
  select: {
    slug: true,
    priceCents: true,
    availability: true,
    reservedUntil: true,
    reservedOrderId: true,
  },
});
console.log("After:", JSON.stringify(after, null, 2));

await prisma.$disconnect();
