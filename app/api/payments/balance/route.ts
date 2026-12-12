import crypto from "crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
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
        return jsonError("This order does not have a confirmed payable amount yet.", 400);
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

      revalidatePath("/");
      revalidatePath("/works");
      revalidatePath("/collections");
      revalidatePath(`/checkout/confirmation/${order.reference}`);
      revalidatePath("/account/orders");
      revalidatePath("/admin/orders");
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
        return jsonError("The studio has not confirmed a payable amount for this commission yet.", 400);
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
      const { calculateShippingFromSwitzerland } = await import("@/lib/shipping-calc");
      const { cleanText } = await import("@/lib/utils");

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

      const addressRaw = body?.address && typeof body.address === "object" ? body.address : null;
      const fullName = cleanText(String(addressRaw?.fullName || session.name || ""), 120);
      const line1 = cleanText(String(addressRaw?.line1 || ""), 200);
      const city = cleanText(String(addressRaw?.city || ""), 120);
      const country = cleanText(String(addressRaw?.country || ""), 2).toUpperCase();
      if (!fullName || !line1 || !city || country.length !== 2) {
        return jsonError("Enter your delivery address before paying. Shipping from Switzerland depends on your country.", 400);
      }
      const address = {
        fullName,
        line1,
        line2: cleanText(String(addressRaw?.line2 || ""), 200) || undefined,
        city,
        region: cleanText(String(addressRaw?.region || ""), 120) || undefined,
        postal: cleanText(String(addressRaw?.postal || ""), 40) || undefined,
        country,
        phone: cleanText(String(addressRaw?.phone || session.phone || ""), 40) || undefined,
      };

      const subtotalCents = selectedItems.reduce(
        (sum, item) => sum + (item.product.priceCents || 0) * item.quantity,
        0,
      );
      if (subtotalCents <= 0) return jsonError("Invalid cart total.", 400);

      const shipping = calculateShippingFromSwitzerland(
        country,
        selectedItems.map((item) => ({
          weightKg: item.product.weightKg,
          widthCm: item.product.widthCm,
          heightCm: item.product.heightCm,
          depthCm: item.product.depthCm,
          quantity: item.quantity,
        })),
      );
      const shippingCents = shipping.shippingCents;
      const totalCents = subtotalCents + shippingCents;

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
          customerName: fullName,
          phone: address.phone || null,
          currency: "USD",
          subtotalCents,
          shippingCents,
          taxCents: 0,
          totalCents,
          shippingMethod: shipping.label,
          address,
          customerNote: `Paid via account balance. Freight zone: ${shipping.zoneLabel}.`,
          items: {
            create: selectedItems.map((item) => ({
              productId: item.productId,
              title: item.product.title,
              slug: item.product.slug,
              imageKey: item.product.images[0]?.storageKey || null,
              unitPriceCents: item.product.priceCents,
              quantity: item.quantity,
            })),
          },
          events: {
            create: {
              toStatus: "DESIGN_PREPARATION",
              note: "Payment confirmed from account balance — moved to Design Preparation.",
            },
          },
        },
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

      revalidatePath("/");
      revalidatePath("/works");
      revalidatePath("/collections");
      revalidatePath("/cart");
      revalidatePath("/account/orders");
      revalidatePath("/admin/orders");
      return NextResponse.json({
        ok: true,
        reference: order.reference,
        balanceAfterCents,
        shippingCents,
        totalCents,
      });
    }

    return jsonError("Missing order, commission, or cart reference.", 400);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Payment failed.", 400);
  }
}
