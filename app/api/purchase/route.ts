import crypto from "crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deductBalanceForPurchase } from "@/lib/account-balance";
import { calculateShippingFromSwitzerland } from "@/lib/shipping-calc";
import { cleanText, jsonError, sameOrigin } from "@/lib/utils";
import { releaseExpiredReservations } from "@/lib/checkout";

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
 * Immediate purchase of a ready-made artwork:
 * address → calculated shipping from Switzerland → optional balance payment.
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

  let address: AddressBody;
  try {
    address = parseAddress(body?.address);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Invalid address.", 400);
  }

  try {
    await releaseExpiredReservations();

    const product = await prisma.product.findFirst({
      where: { id: productId, published: true },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
    });
    if (!product) return jsonError("That work is not listed.", 404);
    if (product.availability === "SOLD") return jsonError("This work has already been sold.", 400);
    if (product.availability === "ARCHIVED") return jsonError("This work is no longer available.", 400);
    if (product.priceCents == null || product.priceCents <= 0) {
      return jsonError("This work does not have a listed price yet. Commission a similar piece instead.", 400);
    }
    if (product.reservedUntil && product.reservedUntil > new Date() && product.reservedOrderId) {
      return jsonError("This work is reserved on another open order.", 400);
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

    const subtotalCents = product.priceCents;
    const shippingCents = shipping.shippingCents;
    const taxCents = 0;
    const totalCents = subtotalCents + shippingCents + taxCents;
    const orderRef = makeOrderRef();

    if (payWithBalance) {
      const { balanceAfterCents } = await deductBalanceForPurchase({
        userId: session.id,
        amountCents: totalCents,
        reference: orderRef,
        description: `Purchase ${product.title} (${orderRef}) via account balance`,
      });

      const order = await prisma.$transaction(async (tx) => {
        const fresh = await tx.product.findUnique({ where: { id: product.id } });
        if (!fresh || fresh.availability === "SOLD" || (fresh.reservedUntil && fresh.reservedUntil > new Date())) {
          throw new Error("This work was just reserved or sold. Please try another piece.");
        }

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
            items: {
              create: {
                productId: product.id,
                title: product.title,
                slug: product.slug,
                imageKey: product.images[0]?.storageKey || null,
                unitPriceCents: product.priceCents,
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

      if (saveAddress) {
        await prisma.address.create({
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
        }).catch(() => undefined);
      }

      revalidatePath("/");
      revalidatePath("/works");
      revalidatePath(`/works/${product.slug}`);
      revalidatePath("/account/orders");
      revalidatePath("/admin/orders");

      return NextResponse.json({
        ok: true,
        paid: true,
        reference: order.reference,
        totalCents,
        shippingCents,
        balanceAfterCents,
        redirectTo: `/checkout/confirmation/${order.reference}`,
      });
    }

    // Create unpaid order so the collector can pay with wallet or balance next.
    const order = await prisma.$transaction(async (tx) => {
      const fresh = await tx.product.findUnique({ where: { id: product.id } });
      if (!fresh || fresh.availability === "SOLD") {
        throw new Error("This work is no longer available.");
      }
      if (fresh.reservedUntil && fresh.reservedUntil > new Date()) {
        throw new Error("This work is reserved on another open order.");
      }

      const reserveUntil = new Date(Date.now() + 60 * 60 * 1000);
      const created = await tx.order.create({
        data: {
          reference: orderRef,
          userId: session.id,
          kind: "PURCHASE",
          status: "RECEIVED",
          paymentStatus: "UNPAID",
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
          customerNote: `Freight zone: ${shipping.zoneLabel}.`,
          items: {
            create: {
              productId: product.id,
              title: product.title,
              slug: product.slug,
              imageKey: product.images[0]?.storageKey || null,
              unitPriceCents: product.priceCents,
              quantity: 1,
            },
          },
          events: { create: { toStatus: "RECEIVED", note: "Order placed with calculated shipping." } },
        },
      });

      await tx.product.update({
        where: { id: product.id },
        data: { reservedOrderId: created.id, reservedUntil: reserveUntil },
      });

      return created;
    });

    if (saveAddress) {
      await prisma.address.create({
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
      }).catch(() => undefined);
    }

    revalidatePath("/account/orders");
    revalidatePath("/admin/orders");

    return NextResponse.json({
      ok: true,
      paid: false,
      reference: order.reference,
      orderId: order.id,
      totalCents,
      shippingCents,
      redirectTo: `/checkout/confirmation/${order.reference}`,
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Purchase could not be completed.", 400);
  }
}
