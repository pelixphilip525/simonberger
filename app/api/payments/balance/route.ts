import crypto from "crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { invalidateCatalogCaches } from "@/lib/cache";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deductBalanceForPurchase } from "@/lib/account-balance";
import { jsonError } from "@/lib/utils";

function makeOrderRef() {
  return `SB-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

const PRE_PAYMENT_COMMISSION_STATUSES = ["DRAFT", "SUBMITTED", "IN_REVIEW", "QUOTED"];

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return jsonError("Sign in to pay with your balance.", 401);

  const body = await request.json().catch(() => null);
  const orderId = typeof body?.orderId === "string" ? body.orderId : "";
  const commissionId = typeof body?.commissionId === "string" ? body.commissionId : "";
  const fromCart = Boolean(body?.fromCart);
  const requestedItemIds = Array.isArray(body?.itemIds)
    ? body.itemIds.filter((id: unknown): id is string => typeof id === "string" && id.length > 0)
    : null;

  try {
    if (orderId) {
      const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: { include: { product: true } } } });
      if (!order || order.userId !== session.id) return jsonError("Order not found.", 404);
      if (order.paymentStatus === "PAID") return jsonError("This order has already been paid.", 400);
      if (order.totalCents == null || order.totalCents <= 0) {
        return jsonError("This order has no payable total. Purchase again with calculated shipping.", 400);
      }
      const soldItem = order.items.find((item) => item.product.availability === "SOLD");
      if (soldItem) {
        return jsonError(`"${soldItem.title}" has already been sold.`, 400);
      }

      const { balanceAfterCents } = await deductBalanceForPurchase({
        userId: session.id,
        amountCents: order.totalCents,
        reference: order.reference,
        description: `Order ${order.reference} paid via account balance`,
      });

      const nextStatus =
        order.status === "RECEIVED" || order.status === "PAYMENT_CONFIRMED"
          ? "DESIGN_PREPARATION"
          : order.status;
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "PAID", status: nextStatus },
      });
      await prisma.product.updateMany({
        where: { id: { in: order.items.map((item) => item.productId) } },
        data: { availability: "SOLD", reservedOrderId: null, reservedUntil: null },
      });
      // No actorId: collector-initiated events never trigger a studio notice.
      await prisma.statusEvent.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: nextStatus,
          note: "Payment confirmed from account balance — moved to Design Preparation.",
        },
      });

      invalidateCatalogCaches();
      revalidatePath("/");
      revalidatePath("/works");
      revalidatePath("/collections");
      revalidatePath(`/checkout/confirmation/${order.reference}`);
      revalidatePath("/account");
      return NextResponse.json({
        ok: true,
        reference: order.reference,
        balanceAfterCents,
      });
    }

    if (commissionId) {
      const commission = await prisma.commission.findUnique({ where: { id: commissionId } });
      if (!commission || commission.userId !== session.id) return jsonError("Commission not found.", 404);
      if (commission.paymentStatus === "PAID") return jsonError("This commission has already been paid.", 400);
      if (commission.payableCents == null || commission.payableCents <= 0) {
        return jsonError("Complete the commission brief so the payable total can be calculated.", 400);
      }

      const { balanceAfterCents } = await deductBalanceForPurchase({
        userId: session.id,
        amountCents: commission.payableCents,
        reference: commission.reference,
        description: `Commission ${commission.reference} paid via account balance`,
      });

      const nextStatus =
        PRE_PAYMENT_COMMISSION_STATUSES.includes(commission.status) || commission.status === "PAYMENT_CONFIRMED"
          ? "DESIGN_PREPARATION"
          : commission.status;
      await prisma.commission.update({
        where: { id: commission.id },
        data: { paymentStatus: "PAID", status: nextStatus },
      });
      await prisma.statusEvent.create({
        data: {
          commissionId: commission.id,
          fromStatus: commission.status,
          toStatus: nextStatus,
          note: "Payment confirmed from account balance — moved to Design Preparation.",
        },
      });

      revalidatePath("/account/commissions");
      revalidatePath("/admin/commissions");
      return NextResponse.json({
        ok: true,
        reference: commission.reference,
        balanceAfterCents,
      });
    }

    if (fromCart) {
      const cart = await prisma.cart.findFirst({
        where: { userId: session.id },
        include: {
          items: {
            include: {
              product: {
                include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
              },
            },
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        return jsonError("Your shopping bag is empty.", 400);
      }

      const selectedItems =
        requestedItemIds && requestedItemIds.length > 0
          ? cart.items.filter((item) => requestedItemIds.includes(item.id))
          : cart.items;

      if (selectedItems.length === 0) {
        return jsonError("Select at least one artwork in your bag to purchase.", 400);
      }

      for (const item of selectedItems) {
        if (!item.product.published || item.product.availability === "SOLD" || item.product.priceCents == null) {
          return jsonError(`"${item.product.title}" is not available for instant purchase.`, 400);
        }
      }

      const {
        evaluateAcquisitionBenefits,
        saveEvaluationSnapshot,
        finalizeOrderPromotions,
      } = await import("@/lib/acquisition-benefits");
      const evaluation = await evaluateAcquisitionBenefits({
        userId: session.id,
        lines: selectedItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPriceCents: item.product.priceCents || 0,
          title: item.product.title,
          isUnique: item.product.isUnique,
          minPriceCents: item.product.minPriceCents,
          maxDiscountPct: item.product.maxDiscountPct,
        })),
      });

      const subtotalCents = evaluation.subtotalAfterDiscountCents;
      if (subtotalCents <= 0) return jsonError("Invalid cart total.", 400);

      // Artwork total only — freight is arranged with the studio after payment (same pattern as wallet).
      const totalCents = subtotalCents;
      const snapshot = await saveEvaluationSnapshot({
        userId: session.id,
        cartId: cart.id,
        evaluation,
      });
      const orderRef = makeOrderRef();
      const { balanceAfterCents } = await deductBalanceForPurchase({
        userId: session.id,
        amountCents: totalCents,
        reference: orderRef,
        description: `Artwork purchase ${orderRef} via account balance`,
      });

      const order = await prisma.order.create({
        data: {
          reference: orderRef,
          userId: session.id,
          kind: "PURCHASE",
          status: "DESIGN_PREPARATION",
          paymentStatus: "PAID",
          email: session.email,
          customerName: session.name,
          phone: session.phone || null,
          currency: "USD",
          subtotalCents,
          shippingCents: null,
          taxCents: 0,
          totalCents,
          shippingMethod: "To be arranged",
          address: Prisma.DbNull,
          customerNote: "Paid via account balance. Shipping to be arranged with the studio after payment.",
          promotionSnapshotId: snapshot.id,
          items: {
            create: selectedItems.map((item) => {
              const priced = evaluation.lines.find((l) => l.productId === item.productId);
              return {
                productId: item.productId,
                title: item.product.title,
                slug: item.product.slug,
                imageKey: item.product.images[0]?.storageKey || null,
                unitPriceCents: priced?.finalUnitCents ?? item.product.priceCents,
                quantity: item.quantity,
              };
            }),
          },
          events: {
            create: {
              toStatus: "DESIGN_PREPARATION",
              note: "Payment confirmed from account balance — moved to Design Preparation.",
            },
          },
        },
      });

      await finalizeOrderPromotions({
        orderId: order.id,
        userId: session.id,
        snapshotId: snapshot.id,
        appliedDiscounts: evaluation.appliedDiscounts,
        appliedBenefits: evaluation.appliedBenefits,
        originalSubtotalCents: evaluation.originalSubtotalCents,
      });

      await prisma.product.updateMany({
        where: { id: { in: selectedItems.map((item) => item.productId) } },
        data: { availability: "SOLD", reservedOrderId: null, reservedUntil: null },
      });

      await prisma.cartItem.deleteMany({
        where: {
          cartId: cart.id,
          id: { in: selectedItems.map((item) => item.id) },
        },
      });

      invalidateCatalogCaches();
      revalidatePath("/");
      revalidatePath("/works");
      revalidatePath("/collections");
      revalidatePath("/cart");
      revalidatePath("/account");
      return NextResponse.json({
        ok: true,
        reference: order.reference,
        balanceAfterCents,
        shippingCents: 0,
        totalCents,
        evaluation,
      });
    }

    return jsonError("Missing order, commission, or cart reference.", 400);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Payment failed.", 400);
  }
}
