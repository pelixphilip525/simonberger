/**
 * Apply a studio-wide sale discount to live catalog + commission pricing rules.
 * Factor 0.6 = 40% off current amounts. Rounds product prices to the nearest $100.
 */
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";
import { DEFAULT_PRICING_RULES } from "../lib/commission-pricing";

const prisma = new PrismaClient();
const FACTOR = 0.6;

function roundHundredUsd(cents: number): number {
  return Math.max(10000, Math.round(cents / 10000) * 10000);
}

async function main() {
  const products = await prisma.product.findMany({
    where: { priceCents: { not: null } },
    select: { id: true, slug: true, priceCents: true },
  });

  let updated = 0;
  for (const product of products) {
    if (product.priceCents == null) continue;
    const next = roundHundredUsd(product.priceCents * FACTOR);
    if (next === product.priceCents) continue;
    await prisma.product.update({
      where: { id: product.id },
      data: { priceCents: next },
    });
    console.log(
      `${product.slug}: $${(product.priceCents / 100).toFixed(0)} → $${(next / 100).toFixed(0)}`,
    );
    updated += 1;
  }

  // Publish discounted commission rate card (matches DEFAULT_PRICING_RULES in code).
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "CommissionPricingRuleSet" (
      "id" TEXT PRIMARY KEY,
      "version" INTEGER NOT NULL,
      "status" TEXT NOT NULL,
      "currency" TEXT NOT NULL DEFAULT 'USD',
      "rulesJson" JSONB NOT NULL,
      "updatedBy" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const current = await prisma.$queryRaw<{ version: number }[]>`
    SELECT version FROM "CommissionPricingRuleSet"
    ORDER BY version DESC, "createdAt" DESC
    LIMIT 1
  `;
  const version = (current[0]?.version || 0) + 1;
  const saved = { ...DEFAULT_PRICING_RULES, version, status: "PUBLISHED" as const };
  await prisma.$executeRaw`
    INSERT INTO "CommissionPricingRuleSet" ("id", "version", "status", "currency", "rulesJson", "updatedBy", "createdAt")
    VALUES (${randomUUID()}, ${version}, ${saved.status}, ${saved.currency}, ${JSON.stringify(saved)}::jsonb, ${"sale-discount"}, NOW())
  `;

  // Soft-refresh unpaid ready-made order line prices from the new catalog (totals recalculated).
  const openOrders = await prisma.order.findMany({
    where: {
      paymentStatus: { in: ["UNPAID", "AWAITING_QUOTE"] },
      kind: { in: ["PURCHASE", "CART"] },
    },
    include: { items: true },
  });

  let ordersTouched = 0;
  for (const order of openOrders) {
    let subtotal = 0;
    let changed = false;
    for (const item of order.items) {
      if (!item.productId) {
        subtotal += (item.unitPriceCents || 0) * item.quantity;
        continue;
      }
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        select: { priceCents: true },
      });
      if (product?.priceCents == null) {
        subtotal += (item.unitPriceCents || 0) * item.quantity;
        continue;
      }
      if (item.unitPriceCents !== product.priceCents) {
        await prisma.orderItem.update({
          where: { id: item.id },
          data: { unitPriceCents: product.priceCents },
        });
        changed = true;
      }
      subtotal += product.priceCents * item.quantity;
    }
    if (!changed && order.subtotalCents === subtotal) continue;
    const shipping = order.shippingCents || 0;
    await prisma.order.update({
      where: { id: order.id },
      data: {
        subtotalCents: subtotal,
        totalCents: subtotal + shipping,
      },
    });
    ordersTouched += 1;
  }

  console.log(`\nProducts updated: ${updated}/${products.length}`);
  console.log(`Commission rules published as version ${version}`);
  console.log(`Open orders repriced: ${ordersTouched}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
