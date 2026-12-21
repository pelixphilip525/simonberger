import crypto from "crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { invalidateCatalogCaches } from "@/lib/cache";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deductBalanceForPurchase } from "@/lib/account-balance";
import { calculateShippingFromSwitzerland } from "@/lib/shipping-calc";
import { cleanText, jsonError, sameOrigin } from "@/lib/utils";

function makeOrderRef() {
  return `SB-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

type AddressBody = {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postal?: string;
  country: string;
  phone?: string;
};

function parseAddress(raw: unknown): AddressBody {
  const a = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const fullName = cleanText(String(a.fullName || a.name || ""), 120);
  const line1 = cleanText(String(a.line1 || ""), 200);
  const city = cleanText(String(a.city || ""), 120);
  const country = cleanText(String(a.country || ""), 2).toUpperCase();
  if (!fullName || !line1 || !city || country.length !== 2) {
    throw new Error("Enter your full delivery address, including country.");
  }
  return {
    fullName,
    line1,
    line2: cleanText(String(a.line2 || ""), 200) || undefined,
    city,
    region: cleanText(String(a.region || ""), 120) || undefined,
    postal: cleanText(String(a.postal || ""), 40) || undefined,
    country,
    phone: cleanText(String(a.phone || ""), 40) || undefined,
  };
}

/**
 * Immediate purchase via account balance only.
 * Crypto wallet payment opens the wallet modal on the client — no unpaid order
 * and no product reservation is created beforehand.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const session = await getSession();
  if (!session) return jsonError("Sign in to purchase this work.", 401);

  const body = await request.json().catch(() => null);
  const productId = cleanText(String(body?.productId || ""), 80);
  const payWithBalance = Boolean(body?.payWithBalance);
  const saveAddress = Boolean(body?.saveAddress);

  if (!productId) return jsonError("Choose an artwork to purchase.", 400);
  if (!payWithBalance) {
    return jsonError(
      "Use Pay with Crypto Wallet to connect a wallet. Unpaid order reservations are no longer created.",
      400,
    );
  }

  let address: AddressBody;
  try {
    address = parseAddress(body?.address);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Invalid address.", 400);
  }

  try {
    // Clear any leftover holds so balance purchase is never blocked by stale reservations.
    await prisma.product.updateMany({
      where: {
        id: productId,
        availability: { in: ["AVAILABLE", "ON_REQUEST"] },
        reservedUntil: { not: null },
      },
      data: { reservedUntil: null, reservedOrderId: null },
    });

    const product = await prisma.product.findFirst({
      where: { id: productId, published: true },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
    });
    if (!product) return jsonError("That work is not listed.", 404);
    if (product.availability === "SOLD") return jsonError("This work has already been sold.", 400);
    if (product.availability === "ARCHIVED") return jsonError("This work is no longer available.", 400);
    if (product.priceCents == null || product.priceCents <= 0) {
      return jsonError("This work does not have a listed price yet.", 400);
    }

    const shipping = calculateShippingFromSwitzerland(address.country, [
      {
        weightKg: product.weightKg,
        widthCm: product.widthCm,
        heightCm: product.heightCm,
        depthCm: product.depthCm,
        quantity: 1,
      },
    ]);

    const {
      evaluateAcquisitionBenefits,
      saveEvaluationSnapshot,
      finalizeOrderPromotions,
    } = await import("@/lib/acquisition-benefits");
    const evaluation = await evaluateAcquisitionBenefits({
      userId: session.id,
      shippingCents: shipping.shippingCents,
      country: address.country,
      lines: [
        {
          productId: product.id,
          quantity: 1,
          unitPriceCents: product.priceCents,
          title: product.title,
          isUnique: product.isUnique,
          minPriceCents: product.minPriceCents,
          maxDiscountPct: product.maxDiscountPct,
        },
      ],
    });

    const subtotalCents = evaluation.subtotalAfterDiscountCents;
    const shippingCents = evaluation.finalShippingCents ?? shipping.shippingCents;
    const taxCents = 0;
    const totalCents = subtotalCents + shippingCents + taxCents;
    const snapshot = await saveEvaluationSnapshot({ userId: session.id, evaluation });
    const orderRef = makeOrderRef();

    const { balanceAfterCents } = await deductBalanceForPurchase({
      userId: session.id,
      amountCents: totalCents,
      reference: orderRef,
      description: `Purchase ${product.title} (${orderRef}) via account balance`,
    });

    const order = await prisma.$transaction(async (tx) => {
      const fresh = await tx.product.findUnique({ where: { id: product.id } });
      if (!fresh || fresh.availability === "SOLD") {
        throw new Error("This work was just sold. Please try another piece.");
      }

      const unitPrice = evaluation.lines[0]?.finalUnitCents ?? product.priceCents;
      const created = await tx.order.create({
        data: {
          reference: orderRef,
          userId: session.id,
          kind: "PURCHASE",
          status: "DESIGN_PREPARATION",
          paymentStatus: "PAID",
          email: session.email,
          customerName: address.fullName,
          phone: address.phone || session.phone || null,
          currency: "USD",
          subtotalCents,
          shippingCents,
          taxCents,
          totalCents,
          shippingMethod: shipping.label,
          address,
          customerNote: `Paid via account balance. Freight zone: ${shipping.zoneLabel}.`,
          promotionSnapshotId: snapshot.id,
          items: {
            create: {
              productId: product.id,
              title: product.title,
              slug: product.slug,
              imageKey: product.images[0]?.storageKey || null,
              unitPriceCents: unitPrice,
              quantity: 1,
            },
          },
          events: {
            create: {
              toStatus: "DESIGN_PREPARATION",
              note: "Payment confirmed from account balance — moved to Design Preparation.",
            },
          },
        },
      });

      await tx.product.update({
        where: { id: product.id },
        data: { availability: "SOLD", reservedOrderId: null, reservedUntil: null },
      });

      return created;
    });

    await finalizeOrderPromotions({
      orderId: order.id,
      userId: session.id,
      snapshotId: snapshot.id,
      appliedDiscounts: evaluation.appliedDiscounts,
      appliedBenefits: evaluation.appliedBenefits,
      originalSubtotalCents: evaluation.originalSubtotalCents,
    });

    if (saveAddress) {
      await prisma.address
        .create({
          data: {
            userId: session.id,
            fullName: address.fullName,
            line1: address.line1,
            line2: address.line2 || null,
            city: address.city,
            region: address.region || null,
            postal: address.postal || null,
            country: address.country,
            phone: address.phone || null,
            isDefault: false,
          },
        })
        .catch(() => undefined);
    }

    invalidateCatalogCaches();
    revalidatePath("/");
    revalidatePath("/works");
    revalidatePath(`/works/${product.slug}`);
    revalidatePath("/account");

    return NextResponse.json({
      ok: true,
      paid: true,
      reference: order.reference,
      totalCents,
      shippingCents,
      balanceAfterCents,
      redirectTo: `/checkout/confirmation/${order.reference}`,
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Purchase could not be completed.", 400);
  }
}
