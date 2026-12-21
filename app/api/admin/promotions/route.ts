import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { evaluateWithContext, type EngineContext } from "@/lib/acquisition-benefits/engine";
import { jsonError } from "@/lib/utils";
import { invalidatePromotionCaches } from "@/lib/cache";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return jsonError("Unauthorized.", 401);

  const { searchParams } = new URL(request.url);
  const view = searchParams.get("view") || "list";

  if (view === "overview") {
    const [active, scheduled, redemptions, discountAgg, ambassadors, entitlements] = await Promise.all([
      prisma.promotion.count({ where: { status: "ACTIVE" } }),
      prisma.promotion.count({ where: { status: "SCHEDULED" } }),
      prisma.promotionRedemption.count({ where: { status: "APPLIED" } }),
      prisma.promotionRedemption.aggregate({
        where: { status: "APPLIED" },
        _sum: { discountAmount: true },
      }),
      prisma.ambassadorProfile.count({ where: { status: "APPROVED" } }),
      prisma.customerEntitlement.count({ where: { status: { in: ["AVAILABLE", "RESERVED"] } } }),
    ]);
    return NextResponse.json({
      activeCampaigns: active,
      scheduledCampaigns: scheduled,
      totalRedemptions: redemptions,
      totalDiscountsCents: discountAgg._sum.discountAmount || 0,
      approvedAmbassadors: ambassadors,
      activeEntitlements: entitlements,
    });
  }

  if (view === "redemptions") {
    const rows = await prisma.promotionRedemption.findMany({
      orderBy: { redeemedAt: "desc" },
      take: 100,
      include: { promotion: true, user: { select: { id: true, name: true, email: true } }, order: true },
    });
    return NextResponse.json({ redemptions: rows });
  }

  if (view === "settings") {
    const settings = await prisma.promotionSettings.upsert({
      where: { id: "default" },
      create: { id: "default" },
      update: {},
    });
    return NextResponse.json({ settings });
  }

  const promotions = await prisma.promotion.findMany({
    include: { products: true, _count: { select: { redemptions: true } } },
    orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
  });
  return NextResponse.json({ promotions });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return jsonError("Unauthorized.", 401);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON.", 400);
  }

  const action = String(body.action || "create");

  if (action === "preview") {
    const lines = (body.lines as Array<{ productId: string; quantity: number; unitPriceCents: number }>) || [];
    const hasPaidOrder = Boolean(body.hasPaidOrder);
    const promotions = await prisma.promotion.findMany({ include: { products: true } });
    const ctx: EngineContext = {
      promotions: promotions.map((p) => ({
        ...p,
        eligibilityRules: (p.eligibilityRules as Record<string, unknown>) || {},
        benefitRules: (p.benefitRules as Record<string, unknown>) || {},
      })),
      hasPaidOrder,
      ambassadorActive: Boolean(body.ambassadorActive),
      ambassadorDiscountPct: Number(body.ambassadorDiscountPct || 10),
      entitlements: [],
      redemptionCounts: {},
      userRedemptionCounts: {},
    };
    const evaluation = evaluateWithContext(
      {
        userId: "preview",
        lines,
        shippingCents: typeof body.shippingCents === "number" ? body.shippingCents : null,
        country: typeof body.country === "string" ? body.country : null,
        includeDraft: true,
        forcePromotionIds: Array.isArray(body.forcePromotionIds) ? (body.forcePromotionIds as string[]) : undefined,
      },
      ctx,
    );
    return NextResponse.json({ evaluation, preview: true });
  }

  if (action === "publish" || action === "pause" || action === "archive") {
    const id = String(body.id || "");
    if (!id) return jsonError("id required.", 400);
    const status = action === "publish" ? "ACTIVE" : action === "pause" ? "PAUSED" : "ARCHIVED";
    const updated = await prisma.promotion.update({
      where: { id },
      data: {
        status,
        publishedAt: action === "publish" ? new Date() : undefined,
        updatedBy: session.email,
      },
    });
    await prisma.promotionAuditLog.create({
      data: {
        promotionId: id,
        administratorId: session.id,
        actionType: action.toUpperCase(),
        updatedValues: { status },
        reason: typeof body.reason === "string" ? body.reason : null,
      },
    });
    invalidatePromotionCaches();
    return NextResponse.json({ promotion: updated });
  }

  if (action === "update") {
    const id = String(body.id || "");
    if (!id) return jsonError("id required.", 400);
    const data: Record<string, unknown> = {};
    for (const key of [
      "name",
      "customerTitle",
      "customerDescription",
      "description",
      "internalNotes",
      "discountType",
      "discountValue",
      "startAt",
      "endAt",
      "timezone",
      "status",
      "priority",
      "stackingPolicy",
      "eligibilityRules",
      "benefitRules",
      "maximumDiscountAmountCents",
      "maximumRedemptions",
      "maximumRedemptionsPerCustomer",
      "showAnnouncement",
      "showHomepage",
      "showCatalogue",
      "showProductPage",
      "showAccount",
      "announcementMessage",
      "announcementHref",
    ] as const) {
      if (key in body) data[key] = body[key];
    }
    if (typeof data.startAt === "string") data.startAt = new Date(data.startAt as string);
    if (typeof data.endAt === "string") data.endAt = new Date(data.endAt as string);
    data.updatedBy = session.email;
    const updated = await prisma.promotion.update({ where: { id }, data });
    if (Array.isArray(body.productIds)) {
      await prisma.promotionProduct.deleteMany({ where: { promotionId: id } });
      const productIds = body.productIds as string[];
      const overrides = (body.productOverrides as Record<string, number>) || {};
      if (productIds.length) {
        await prisma.promotionProduct.createMany({
          data: productIds.map((productId) => ({
            promotionId: id,
            productId,
            discountOverride: overrides[productId] ?? null,
            enabled: true,
          })),
        });
      }
    }
    await prisma.promotionAuditLog.create({
      data: {
        promotionId: id,
        administratorId: session.id,
        actionType: "UPDATE",
        updatedValues: JSON.parse(JSON.stringify(data)),
      },
    });
    invalidatePromotionCaches();
    return NextResponse.json({ promotion: updated });
  }

  if (action === "settings") {
    const settings = await prisma.promotionSettings.upsert({
      where: { id: "default" },
      create: { id: "default", ...(body.settings as object) },
      update: (body.settings as object) || {},
    });
    invalidatePromotionCaches();
    return NextResponse.json({ settings });
  }

  // create
  const slug = String(body.slug || `promo-${randomUUID().slice(0, 8)}`);
  const created = await prisma.promotion.create({
    data: {
      promotionType: String(body.promotionType || "CHRISTMAS_ACQUISITION"),
      name: String(body.name || "New promotion"),
      slug,
      description: String(body.description || ""),
      customerTitle: String(body.customerTitle || ""),
      customerDescription: String(body.customerDescription || ""),
      discountType: String(body.discountType || "PERCENT"),
      discountValue: Number(body.discountValue || 0),
      status: "DRAFT",
      createdBy: session.email,
      updatedBy: session.email,
    },
  });
  invalidatePromotionCaches();
  return NextResponse.json({ promotion: created });
}
