import { prisma } from "@/lib/db";
import { cached } from "@/lib/cache";
import { evaluateWithContext, type EngineContext } from "./engine";
import { effectivePromotionStatus } from "./time";
import type { EvaluationInput, EvaluationResult, PromotionRecord } from "./types";

function mapPromotion(row: {
  id: string;
  promotionType: string;
  name: string;
  slug: string;
  description: string;
  customerTitle: string;
  customerDescription: string;
  discountType: string;
  discountValue: number;
  startAt: Date | null;
  endAt: Date | null;
  timezone: string;
  status: string;
  priority: number;
  stackingPolicy: string;
  eligibilityRules: unknown;
  benefitRules: unknown;
  maximumDiscountAmountCents: number | null;
  maximumRedemptions: number | null;
  maximumRedemptionsPerCustomer: number | null;
  showAnnouncement: boolean;
  showHomepage: boolean;
  showCatalogue: boolean;
  showProductPage: boolean;
  showAccount: boolean;
  announcementMessage: string;
  announcementHref: string | null;
  products: Array<{
    productId: string;
    discountOverride: number | null;
    maximumDiscountOverrideCents: number | null;
    enabled: boolean;
  }>;
}): PromotionRecord {
  return {
    ...row,
    eligibilityRules: (row.eligibilityRules as Record<string, unknown>) || {},
    benefitRules: (row.benefitRules as Record<string, unknown>) || {},
  };
}

export async function loadPromotionsForEvaluation(includeDraft = false): Promise<PromotionRecord[]> {
  const statuses = includeDraft
    ? ["DRAFT", "SCHEDULED", "ACTIVE", "PAUSED"]
    : ["SCHEDULED", "ACTIVE"];
  const loader = async () => {
    const rows = await prisma.promotion.findMany({
      where: { status: { in: statuses } },
      include: { products: true },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
    });
    return rows.map(mapPromotion);
  };
  if (includeDraft) return loader();
  return cached("promo:eval:live", 20_000, loader);
}

export async function buildEngineContext(userId?: string | null): Promise<EngineContext> {
  const promotions = await loadPromotionsForEvaluation(false);
  let hasPaidOrder = false;
  let ambassadorActive = false;
  let ambassadorDiscountPct = 10;
  let entitlements: EngineContext["entitlements"] = [];
  const redemptionCounts: Record<string, number> = {};
  const userRedemptionCounts: Record<string, number> = {};

  const redemptions = await cached("engine:redemption-counts", 20_000, () =>
    prisma.promotionRedemption.groupBy({
      by: ["promotionId"],
      where: { status: "APPLIED", promotionId: { not: null } },
      _count: true,
    }),
  );
  for (const r of redemptions) {
    if (r.promotionId) redemptionCounts[r.promotionId] = r._count;
  }

  if (userId) {
    hasPaidOrder = Boolean(
      await prisma.order.findFirst({
        where: { userId, paymentStatus: "PAID" },
        select: { id: true },
      }),
    );
    const amb = await prisma.ambassadorProfile.findUnique({ where: { userId } });
    if (amb && amb.status === "APPROVED" && (!amb.expiresAt || amb.expiresAt > new Date())) {
      ambassadorActive = true;
      ambassadorDiscountPct = amb.discountPercentage;
    }
    const entitlementRows = await prisma.customerEntitlement.findMany({
      where: { userId, status: { in: ["AVAILABLE", "RESERVED"] } },
    });
    entitlements = entitlementRows.map((e) => ({
      id: e.id,
      benefitType: e.benefitType,
      promotionId: e.promotionId,
      benefitValue: e.benefitValue,
      status: e.status,
      expiresAt: e.expiresAt,
      benefitPayload:
        e.benefitPayload && typeof e.benefitPayload === "object" && !Array.isArray(e.benefitPayload)
          ? (e.benefitPayload as Record<string, unknown>)
          : null,
    }));

    // Birthday window privilege (month/day only).
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { birthMonth: true, birthDay: true },
    });
    if (user?.birthMonth && user?.birthDay) {
      const settings = await prisma.promotionSettings.findUnique({ where: { id: "default" } });
      const windowDays = settings?.birthdayWindowDays ?? 7;
      const { localDateString, DEFAULT_TZ } = await import("./time");
      const today = localDateString(new Date(), settings?.businessTimezone || DEFAULT_TZ);
      const [, m, d] = today.split("-").map(Number);
      const birthdayThisYear = new Date(Date.UTC(new Date().getUTCFullYear(), user.birthMonth - 1, user.birthDay));
      const todayDate = new Date(Date.UTC(new Date().getUTCFullYear(), m - 1, d));
      const diffDays = Math.round((todayDate.getTime() - birthdayThisYear.getTime()) / 86400000);
      if (Math.abs(diffDays) <= Math.floor(windowDays / 2)) {
        const hasBirthdayEnt = entitlements.some((e) => e.benefitType === "BIRTHDAY_PRIVILEGE");
        if (!hasBirthdayEnt) {
          const promo = promotions.find((p) => p.promotionType === "BIRTHDAY_PRIVILEGE");
          entitlements.push({
            id: `birthday-ephemeral-${userId}`,
            benefitType: "BIRTHDAY_PRIVILEGE",
            promotionId: promo?.id ?? null,
            benefitValue: promo?.discountValue ?? 10,
            status: "AVAILABLE",
            expiresAt: null,
          });
        }
      }
    }

    const userReds = await prisma.promotionRedemption.groupBy({
      by: ["promotionId"],
      where: { userId, status: "APPLIED", promotionId: { not: null } },
      _count: true,
    });
    for (const r of userReds) {
      if (r.promotionId) userRedemptionCounts[r.promotionId] = r._count;
    }
  }

  return {
    promotions,
    hasPaidOrder,
    ambassadorActive,
    ambassadorDiscountPct,
    entitlements,
    redemptionCounts,
    userRedemptionCounts,
  };
}

/** Server-authoritative evaluation for cart/checkout/catalogue. */
export async function evaluateAcquisitionBenefits(input: EvaluationInput): Promise<EvaluationResult> {
  const ctx = await buildEngineContext(input.userId);
  if (input.includeDraft) {
    ctx.promotions = await loadPromotionsForEvaluation(true);
  }
  return evaluateWithContext(input, ctx);
}

export async function getPublicAnnouncement(now = new Date()) {
  const result = await evaluateAcquisitionBenefits({ userId: null, lines: [], now });
  return result.announcement;
}

export type PublicAnnouncement = {
  message: string;
  href: string | null;
  promotionId: string;
};

/** Cheap public announcement lookup for the site chrome. */
export async function getCachedAnnouncement(_now = new Date()): Promise<PublicAnnouncement | null> {
  return cached("promo:announcement", 20_000, async () => {
    const promos = await prisma.promotion.findMany({
      where: { showAnnouncement: true, status: { in: ["ACTIVE", "SCHEDULED"] } },
      orderBy: { priority: "desc" },
      select: {
        id: true,
        status: true,
        startAt: true,
        endAt: true,
        announcementMessage: true,
        announcementHref: true,
      },
    });
    const live = promos.find((p) => effectivePromotionStatus(p.status, new Date(), p.startAt, p.endAt) === "ACTIVE");
    if (!live?.announcementMessage) return null;
    return {
      message: live.announcementMessage,
      href: live.announcementHref,
      promotionId: live.id,
    };
  });
}

export async function getHomepageBenefitCards() {
  const promos = await cached("promo:homepage-cards", 20_000, () =>
    prisma.promotion.findMany({
      where: { status: "ACTIVE", showHomepage: true },
      orderBy: [{ priority: "desc" }, { name: "asc" }],
      take: 8,
    }),
  );
  // Also surface SCHEDULED that are already in window via effective check in engine;
  // for homepage, only ACTIVE status as stored — admins publish to ACTIVE.
  return promos.map((p) => ({
    id: p.id,
    type: p.promotionType,
    title: p.customerTitle || p.name,
    description: p.customerDescription || p.description,
    discountLabel:
      p.discountType === "PERCENT" && p.discountValue > 0
        ? `${p.discountValue}%`
        : p.discountType === "FIXED" && p.discountValue > 0
          ? `$${(p.discountValue / 100).toFixed(0)}`
          : null,
    href: "/acquisition-benefits",
  }));
}

export async function saveEvaluationSnapshot(input: {
  userId?: string | null;
  cartId?: string | null;
  commissionId?: string | null;
  evaluation: EvaluationResult;
}) {
  return prisma.promotionCalculationSnapshot.create({
    data: {
      userId: input.userId || null,
      cartId: input.cartId || null,
      commissionId: input.commissionId || null,
      pricingVersion: input.evaluation.calculationVersion,
      promotionRuleVersions: input.evaluation.appliedDiscounts.map((d) => d.promotionId),
      originalAmounts: {
        subtotal: input.evaluation.originalSubtotalCents,
        shipping: input.evaluation.originalShippingCents,
      },
      appliedDiscounts: JSON.parse(JSON.stringify(input.evaluation.appliedDiscounts)),
      appliedBenefits: JSON.parse(JSON.stringify(input.evaluation.appliedBenefits)),
      finalAmounts: {
        subtotal: input.evaluation.subtotalAfterDiscountCents,
        shipping: input.evaluation.finalShippingCents,
        payable: input.evaluation.payableCents,
        savings: input.evaluation.totalSavingsCents,
      },
      currency: input.evaluation.currency,
    },
  });
}
