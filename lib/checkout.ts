import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { sendMail, siteUrl } from "@/lib/email";
import { formatUsd, referenceCode } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

const include = {
  items: {
    include: {
      product: { include: { category: true, images: { orderBy: { sortOrder: "asc" as const }, take: 1 } } },
    },
  },
} satisfies Prisma.CartInclude;

const RELEASE_TTL_MS = 30_000;
let lastReleaseAt = 0;
let releaseInflight: Promise<void> | null = null;

export async function releaseExpiredReservations() {
  if (releaseInflight) return releaseInflight;
  if (Date.now() - lastReleaseAt < RELEASE_TTL_MS) return;
  releaseInflight = releaseExpiredReservationsNow()
    .then(() => {
      lastReleaseAt = Date.now();
    })
    .finally(() => {
      releaseInflight = null;
    });
  return releaseInflight;
}

async function releaseExpiredReservationsNow() {
  await prisma.product.updateMany({
    where: {
      reservedUntil: { lt: new Date() },
      availability: { in: ["AVAILABLE", "ON_REQUEST"] },
    },
    data: { reservedUntil: null, reservedOrderId: null },
  });

  // Drop holds tied to cancelled or already-settled orders so priced works stay buyable.
  const held = await prisma.product.findMany({
    where: {
      reservedOrderId: { not: null },
      availability: { in: ["AVAILABLE", "ON_REQUEST"] },
    },
    select: { id: true, reservedOrderId: true },
  });
  const orderIds = [...new Set(held.map((product) => product.reservedOrderId).filter((id): id is string => Boolean(id)))];
  const orders = orderIds.length
    ? await prisma.order.findMany({
        where: { id: { in: orderIds } },
        select: { id: true, status: true, paymentStatus: true },
      })
    : [];
  const orderById = new Map(orders.map((order) => [order.id, order]));
  const staleIds = held
    .filter((product) => {
      if (!product.reservedOrderId) return false;
      const order = orderById.get(product.reservedOrderId);
      return (
        !order ||
        order.status === "CANCELLED" ||
        order.paymentStatus === "PAID" ||
        order.paymentStatus === "REFUNDED" ||
        order.paymentStatus === "NOT_REQUIRED"
      );
    })
    .map((product) => product.id);
  if (staleIds.length) {
    await prisma.product.updateMany({
      where: { id: { in: staleIds } },
      data: { reservedUntil: null, reservedOrderId: null },
    });
  }
}

export async function getExistingCart(userId: string | null, guestKey: string | null) {
  if (userId) {
    return prisma.cart.findUnique({ where: { userId }, include });
  }
  if (!guestKey) return null;
  return prisma.cart.findUnique({ where: { guestKey }, include });
}

export async function getOrCreateCart(userId: string | null, guestKey: string | null) {
  if (userId) {
    return prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
      include,
    });
  }
  if (!guestKey) return null;
  return prisma.cart.upsert({
    where: { guestKey },
    create: { guestKey },
    update: {},
    include,
  });
}

export async function mergeGuestCart(userId: string, guestKey: string | null) {
  if (!guestKey) return;
  const guest = await prisma.cart.findUnique({ where: { guestKey }, include: { items: true } });
  if (!guest) return;
  const cart = await prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
  for (const item of guest.items) {
    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId: item.productId } },
      create: { cartId: cart.id, productId: item.productId, quantity: item.quantity },
      update: {},
    });
  }
  await prisma.cart.delete({ where: { id: guest.id } });
}

export type AddressInput = {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postal?: string;
  country: string;
  phone?: string;
};

export async function quoteOrder(input: {
  userId: string | null;
  guestKey: string | null;
  shippingMethodId: string;
  country: string;
}) {
  await releaseExpiredReservations();
  const cart = await getOrCreateCart(input.userId, input.guestKey);
  if (!cart || cart.items.length === 0) throw new Error("Your cart is empty.");
  const method = await prisma.shippingMethod.findFirst({ where: { id: input.shippingMethodId, active: true } });
  if (!method) throw new Error("Choose a delivery method.");
  const countries = method.countries.split(",").map((item) => item.trim().toUpperCase()).filter(Boolean);
  if (countries.length && !countries.includes(input.country.toUpperCase())) {
    throw new Error("That delivery method is not offered for this country.");
  }

  let listSubtotal = 0;
  const lines = [];
  for (const item of cart.items) {
    const product = item.product;
    if (!product.published || product.availability === "ARCHIVED") {
      throw new Error(`${product.title} is no longer listed.`);
    }
    const purchasable =
      (product.availability === "AVAILABLE" || product.availability === "ON_REQUEST") &&
      product.priceCents != null &&
      product.priceCents > 0;
    if (!purchasable) throw new Error(`${product.title} is not currently for sale.`);
    if (product.isUnique && item.quantity !== 1) throw new Error(`${product.title} is a unique work.`);
    listSubtotal += (product.priceCents || 0) * item.quantity;
    lines.push({ item, product });
  }

  // Prefer an explicit method price; otherwise calculate freight from Switzerland.
  let shippingCents = method.priceCents;
  if (shippingCents == null) {
    const { calculateShippingFromSwitzerland } = await import("@/lib/shipping-calc");
    const quote = calculateShippingFromSwitzerland(
      input.country,
      lines.map((line) => ({
        weightKg: line.product.weightKg,
        widthCm: line.product.widthCm,
        heightCm: line.product.heightCm,
        depthCm: line.product.depthCm,
        quantity: line.item.quantity,
      })),
    );
    shippingCents = quote.shippingCents;
  }

  const { evaluateAcquisitionBenefits, saveEvaluationSnapshot } = await import("@/lib/acquisition-benefits");
  const evaluation = await evaluateAcquisitionBenefits({
    userId: input.userId,
    shippingCents,
    country: input.country,
    lines: lines.map((line) => ({
      productId: line.product.id,
      quantity: line.item.quantity,
      unitPriceCents: line.product.priceCents || 0,
      title: line.product.title,
      isUnique: line.product.isUnique,
      minPriceCents: line.product.minPriceCents,
      maxDiscountPct: line.product.maxDiscountPct,
    })),
  });

  const subtotal = evaluation.subtotalAfterDiscountCents;
  const finalShipping = evaluation.finalShippingCents ?? shippingCents;
  const rule = await prisma.taxRule.findFirst({
    where: { country: input.country.toUpperCase(), active: true },
  });
  const taxCents = rule ? Math.round((subtotal * rule.rateBps) / 10000) : 0;
  const hasUnpriced = lines.some((line) => line.product.priceCents == null);
  const totalCents = finalShipping == null || hasUnpriced ? null : subtotal + finalShipping + taxCents;

  const snapshot = await saveEvaluationSnapshot({
    userId: input.userId,
    cartId: cart.id,
    evaluation: { ...evaluation, taxCents, payableCents: totalCents },
  });

  return {
    cart,
    method,
    lines,
    subtotal,
    listSubtotal,
    taxCents,
    shippingCents: finalShipping,
    totalCents,
    rule,
    evaluation,
    promotionSnapshotId: snapshot.id,
  };
}

export async function placeOrder(input: {
  userId: string | null;
  guestKey: string | null;
  email: string;
  customerName: string;
  phone?: string;
  address: AddressInput;
  shippingMethodId: string;
  customerNote?: string;
  idempotencyKey: string;
}) {
  const existing = await prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing) return existing;

  const quote = await quoteOrder({
    userId: input.userId,
    guestKey: input.guestKey,
    shippingMethodId: input.shippingMethodId,
    country: input.address.country,
  });

  if (quote.totalCents == null) {
    throw new Error("Could not calculate a payable total. Check that every work has a listed price and a delivery country is set.");
  }

  const reference = await uniqueReference("SB");
  const paymentStatus = "UNPAID";

  const order = await prisma.$transaction(async (tx) => {
    for (const line of quote.lines) {
      const fresh = await tx.product.findUnique({ where: { id: line.product.id } });
      if (
        !fresh ||
        fresh.availability === "SOLD" ||
        fresh.availability === "ARCHIVED" ||
        fresh.priceCents == null
      ) {
        throw new Error(`${line.product.title} is no longer available.`);
      }
    }

    const created = await tx.order.create({
      data: {
        reference,
        userId: input.userId,
        kind: "PURCHASE",
        status: "RECEIVED",
        paymentStatus,
        email: input.email,
        customerName: input.customerName,
        phone: input.phone || null,
        subtotalCents: quote.subtotal,
        shippingCents: quote.shippingCents,
        taxCents: quote.taxCents,
        totalCents: quote.totalCents,
        shippingMethod: quote.method.name,
        address: input.address,
        customerNote: input.customerNote || "",
        idempotencyKey: input.idempotencyKey,
        promotionSnapshotId: quote.promotionSnapshotId,
        items: {
          create: quote.lines.map((line) => {
            const priced = quote.evaluation.lines.find((l) => l.productId === line.product.id);
            return {
              productId: line.product.id,
              title: line.product.title,
              slug: line.product.slug,
              imageKey: line.product.images[0]?.storageKey || null,
              unitPriceCents: priced?.finalUnitCents ?? line.product.priceCents,
              quantity: line.item.quantity,
            };
          }),
        },
        events: { create: { toStatus: "RECEIVED", note: "Order placed." } },
      },
    });

    // No product reservation — works stay purchasable until payment confirms the sale.
    await tx.cartItem.deleteMany({ where: { cartId: quote.cart.id } });
    return created;
  });

  await audit({
    actorId: input.userId,
    action: "order.placed",
    entityType: "Order",
    entityId: order.id,
    metadata: { reference: order.reference, totalCents: order.totalCents },
  });

  const totalLine = order.totalCents == null ? "Total: to be confirmed" : `Total: ${formatUsd(order.totalCents)}`;
  await sendMail({
    to: order.email,
    subject: `Order ${order.reference}`,
    text: [
      `Thank you, ${order.customerName}.`,
      ``,
      `Your order reference is ${order.reference}.`,
      totalLine,
      `Delivery: ${order.shippingMethod}`,
      ``,
      `You can pay from your order page: ${siteUrl()}/checkout/confirmation/${order.reference}`,
      ``,
      `Payment is marked received only after the studio's server verifies the transaction.`,
    ].join("\n"),
  }).catch(() => undefined);

  return order;
}

/** @deprecated Acquisition / quote requests are retired — collectors pay listed price + shipping directly. */
export async function requestAcquisition(_input: {
  productId: string;
  userId: string | null;
  name: string;
  email: string;
  phone?: string;
  note?: string;
  country?: string;
}): Promise<never> {
  throw new Error(
    "Acquisition requests are no longer used. Purchase priced works with calculated shipping, or submit a customization request.",
  );
}

async function uniqueReference(prefix: string) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const reference = referenceCode(prefix);
    const found = await prisma.order.findUnique({ where: { reference } });
    if (!found) return reference;
  }
  throw new Error("Could not allocate an order reference.");
}

export async function addToCart(input: { userId: string | null; guestKey: string; productId: string; quantity: number }) {
  const product = await prisma.product.findFirst({ where: { id: input.productId, published: true } });
  if (!product) throw new Error("That work is not listed.");
  if (product.availability === "SOLD" || product.availability === "ARCHIVED") {
    throw new Error("This work is not currently for sale.");
  }
  if (product.priceCents == null || product.priceCents <= 0) {
    throw new Error("This work does not have a listed price. Commission a similar piece instead.");
  }
  if (product.availability !== "AVAILABLE" && product.availability !== "ON_REQUEST") {
    throw new Error("This work is not currently for sale.");
  }
  const quantity = product.isUnique ? 1 : Math.max(1, Math.min(5, input.quantity));
  const cart = await getOrCreateCart(input.userId, input.guestKey);
  if (!cart) throw new Error("Cart could not be opened.");
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId: product.id } },
    create: { cartId: cart.id, productId: product.id, quantity },
    update: { quantity },
  });
}
