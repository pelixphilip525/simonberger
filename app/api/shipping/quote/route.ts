import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { calculateShippingFromSwitzerland, type ShippingParcel } from "@/lib/shipping-calc";
import { cleanText, jsonError } from "@/lib/utils";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const country = cleanText(String(body?.country || ""), 2).toUpperCase();
  if (!country || country.length !== 2) {
    return jsonError("Choose a destination country.", 400);
  }

  const productIds: string[] = Array.isArray(body?.productIds)
    ? body.productIds.filter((id: unknown): id is string => typeof id === "string" && id.length > 0)
    : [];
  const singleProductId = cleanText(String(body?.productId || ""), 80);

  const ids = productIds.length > 0 ? productIds : singleProductId ? [singleProductId] : [];

  let parcels: ShippingParcel[] = [];
  if (ids.length > 0) {
    const products = await prisma.product.findMany({
      where: { id: { in: ids }, published: true },
      select: {
        id: true,
        weightKg: true,
        widthCm: true,
        heightCm: true,
        depthCm: true,
      },
    });
    if (products.length === 0) return jsonError("No listed artworks found for shipping.", 404);
    parcels = products.map((product) => ({
      weightKg: product.weightKg,
      widthCm: product.widthCm,
      heightCm: product.heightCm,
      depthCm: product.depthCm,
      quantity: 1,
    }));
  } else if (body?.parcel && typeof body.parcel === "object") {
    parcels = [
      {
        weightKg: Number(body.parcel.weightKg) || null,
        widthCm: Number(body.parcel.widthCm) || null,
        heightCm: Number(body.parcel.heightCm) || null,
        depthCm: Number(body.parcel.depthCm) || null,
        quantity: Number(body.parcel.quantity) || 1,
      },
    ];
  } else {
    parcels = [{}];
  }

  try {
    const quote = calculateShippingFromSwitzerland(country, parcels);
    return NextResponse.json({ quote });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not calculate shipping.", 400);
  }
}
