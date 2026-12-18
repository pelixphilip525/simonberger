import { explainRejected, mergeBenefits, selectBestMonetary } from "./combine";
import { applyFixedDiscount, applyPercentDiscount, clampCents } from "./money";
import { effectivePromotionStatus } from "./time";
import type {
  AcquisitionProgress,
  AppliedBenefit,
  AppliedMonetaryDiscount,
  EvaluationInput,
  EvaluationResult,
  IneligiblePromotion,
  LinePriceResult,
  PromotionRecord,
  PromotionType,
} from "./types";

export type EngineContext = {
  promotions: PromotionRecord[];
  hasPaidOrder: boolean;
  ambassadorActive: boolean;
  ambassadorDiscountPct: number;
  entitlements: Array<{
    id: string;
    benefitType: string;
    promotionId: string | null;
    benefitValue: number | null;
    status: string;
    expiresAt: Date | null;
    benefitPayload?: Record<string, unknown> | null;
  }>;
  redemptionCounts: Record<string, number>;
  userRedemptionCounts: Record<string, number>;
};

function eligibleUnitCount(lines: EvaluationInput["lines"]): number {
  return lines.reduce((sum, line) => sum + Math.max(0, line.quantity), 0);
}

export function buildAcquisitionProgress(unitCount: number): AcquisitionProgress {
  const milestones = [
    { count: 1, label: "Begin your collection.", unlocked: unitCount >= 1 },
    { count: 2, label: "Complimentary services.", unlocked: unitCount >= 2 },
    { count: 3, label: "Unlock 10% off.", unlocked: unitCount >= 3 },
  ];
  let message = "Add an eligible artwork to begin your collection.";
  let nextHint: string | null = "Add one eligible artwork to begin.";
  if (unitCount === 1) {
    message = "Your collection has begun.";
    nextHint = "Add one more eligible artwork to unlock complimentary call reservation and customization benefits.";
  } else if (unitCount === 2) {
    message = "Your additional acquisition benefits are unlocked.";
    nextHint = "Add one more eligible artwork to qualify for the 10% collection discount.";
  } else if (unitCount >= 3) {
    message = "Your collection acquisition benefits are unlocked.";
    nextHint = null;
  }
  return { eligibleUnitCount: unitCount, milestones, message, nextHint };
}

function isPromotionLive(promo: PromotionRecord, now: Date, includeDraft: boolean, forceIds?: string[]): boolean {
  if (forceIds?.includes(promo.id)) return true;
  if (includeDraft && promo.status === "DRAFT") return true;
  const effective = effectivePromotionStatus(promo.status, now, promo.startAt, promo.endAt);
  return effective === "ACTIVE";
}

function productDiscountPct(promo: PromotionRecord, productId: string): number | null {
  const row = promo.products.find((p) => p.productId === productId && p.enabled);
  if (promo.products.length > 0) {
    if (!row) return null;
    if (row.discountOverride != null) return row.discountOverride;
  }
  if (promo.discountType === "PERCENT") return promo.discountValue;
  return null;
}

function productInList(promo: PromotionRecord, productId: string): boolean {
  if (!promo.products.length) return true;
  return promo.products.some((p) => p.productId === productId && p.enabled);
}

/**
 * Pure evaluation — pass loaded promotions + customer context.
 * Used by DB wrapper and unit tests.
 */
export function evaluateWithContext(input: EvaluationInput, ctx: EngineContext): EvaluationResult {
  const now = input.now ?? new Date();
  const currency = input.currency || "USD";
  const lines = input.lines.filter((l) => l.quantity > 0 && l.unitPriceCents > 0);
  const unitCount = eligibleUnitCount(lines);
  const originalSubtotal = lines.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0);
  const monetaryCandidates: AppliedMonetaryDiscount[] = [];
  const benefits: AppliedBenefit[] = [];
  const ineligible: IneligiblePromotion[] = [];
  const live = ctx.promotions.filter((p) =>
    isPromotionLive(p, now, Boolean(input.includeDraft), input.forcePromotionIds),
  );

  // —— Christmas / product-specific percent (LINE scope) ——
  for (const promo of live.filter((p) => p.promotionType === "CHRISTMAS_ACQUISITION" || p.promotionType === "NEW_RELEASE_PRIVILEGE" || p.promotionType === "WISHLIST_OFFER" || p.promotionType === "CURATED_COLLECTION")) {
    for (const line of lines) {
      if (!productInList(promo, line.productId)) {
        ineligible.push({
          promotionId: promo.id,
          promotionType: promo.promotionType,
          name: promo.name,
          reason: "This artwork is not included in the campaign.",
        });
        continue;
      }
      const pct = productDiscountPct(promo, line.productId);
      if (pct == null || pct <= 0) continue;
      const list = line.unitPriceCents * line.quantity;
      const overrideMax =
        promo.products.find((p) => p.productId === line.productId)?.maximumDiscountOverrideCents ??
        promo.maximumDiscountAmountCents;
      const { savingsCents } = applyPercentDiscount(list, pct, {
        maxDiscountCents: overrideMax,
        minPriceCents: line.minPriceCents != null ? line.minPriceCents * line.quantity : null,
      });
      if (line.maxDiscountPct != null && pct > line.maxDiscountPct) {
        ineligible.push({
          promotionId: promo.id,
          promotionType: promo.promotionType,
          name: promo.name,
          reason: "Discount exceeds the artwork maximum.",
        });
        continue;
      }
      if (savingsCents <= 0) continue;
      monetaryCandidates.push({
        promotionId: promo.id,
        promotionType: promo.promotionType,
        name: promo.name,
        scope: "LINE",
        productId: line.productId,
        discountType: "PERCENT",
        discountValue: pct,
        savingsCents,
        label: `${promo.customerTitle || promo.name} (−${pct}%)`,
      });
    }
  }

  // —— First acquisition (ORDER scope) ——
  const first = live.find((p) => p.promotionType === "FIRST_ACQUISITION");
  if (first) {
    const catalogueGuest = Boolean(input.forCatalogue && !input.userId);
    if (!input.userId && !catalogueGuest) {
      ineligible.push({
        promotionId: first.id,
        promotionType: first.promotionType,
        name: first.name,
        reason: "Sign in to confirm first-acquisition eligibility.",
      });
    } else if (ctx.hasPaidOrder) {
      ineligible.push({
        promotionId: first.id,
        promotionType: first.promotionType,
        name: first.name,
        reason: "You already have a completed acquisition.",
      });
    } else {
      const pct = first.discountType === "PERCENT" ? first.discountValue : 30;
      const { savingsCents } = applyPercentDiscount(originalSubtotal, pct, {
        maxDiscountCents: first.maximumDiscountAmountCents,
      });
      if (savingsCents > 0) {
        monetaryCandidates.push({
          promotionId: first.id,
          promotionType: first.promotionType,
          name: first.name,
          scope: "ORDER",
          discountType: "PERCENT",
          discountValue: pct,
          savingsCents,
          label: `${first.customerTitle || first.name} (−${pct}%)`,
        });
      }
      const rules = first.benefitRules || {};
      if (rules.complimentaryShipping !== false) {
        benefits.push({
          kind: "COMPLIMENTARY_SHIPPING",
          promotionId: first.id,
          promotionType: first.promotionType,
          label: "Complimentary shipping on your first acquisition",
          amountCents: input.shippingCents ?? undefined,
        });
      }
    }
  }

  // —— Multi-artwork ——
  const multi = live.find((p) => p.promotionType === "MULTI_ARTWORK_ACQUISITION");
  if (multi) {
    const rules = multi.benefitRules || {};
    const qtyDiscountAt = Number(rules.quantityDiscountAt ?? 3);
    const serviceAt = Number(rules.serviceBenefitsAt ?? 2);
    const pct = multi.discountType === "PERCENT" ? multi.discountValue : 10;
    if (unitCount >= qtyDiscountAt) {
      const { savingsCents } = applyPercentDiscount(originalSubtotal, pct, {
        maxDiscountCents: multi.maximumDiscountAmountCents,
      });
      if (savingsCents > 0) {
        monetaryCandidates.push({
          promotionId: multi.id,
          promotionType: multi.promotionType,
          name: multi.name,
          scope: "ORDER",
          discountType: "PERCENT",
          discountValue: pct,
          savingsCents,
          label: `${multi.customerTitle || multi.name} (−${pct}%)`,
        });
      }
    } else {
      ineligible.push({
        promotionId: multi.id,
        promotionType: multi.promotionType,
        name: multi.name,
        reason: `Add ${qtyDiscountAt - unitCount} more eligible artwork${qtyDiscountAt - unitCount === 1 ? "" : "s"} for the collection discount.`,
      });
    }
    if (unitCount >= serviceAt) {
      benefits.push({
        kind: "COMPLIMENTARY_CALL",
        promotionId: multi.id,
        promotionType: multi.promotionType,
        label: "Complimentary call reservation",
      });
      benefits.push({
        kind: "CUSTOMIZATION_WAIVER",
        promotionId: multi.id,
        promotionType: multi.promotionType,
        label: "Complimentary eligible customization",
      });
      benefits.push({
        kind: "PRIORITY_DELIVERY",
        promotionId: multi.id,
        promotionType: multi.promotionType,
        label: "Priority delivery processing",
      });
    }
  }

  // —— Ambassador ——
  const amb = live.find((p) => p.promotionType === "ART_AMBASSADOR");
  if (amb) {
    if (ctx.ambassadorActive) {
      const pct = ctx.ambassadorDiscountPct || amb.discountValue || 10;
      const { savingsCents } = applyPercentDiscount(originalSubtotal, pct, {
        maxDiscountCents: amb.maximumDiscountAmountCents,
      });
      if (savingsCents > 0) {
        monetaryCandidates.push({
          promotionId: amb.id,
          promotionType: amb.promotionType,
          name: amb.name,
          scope: "ORDER",
          discountType: "PERCENT",
          discountValue: pct,
          savingsCents,
          label: `${amb.customerTitle || amb.name} (−${pct}%)`,
        });
      }
    } else {
      ineligible.push({
        promotionId: amb.id,
        promotionType: amb.promotionType,
        name: amb.name,
        reason: "Art Ambassador approval is required.",
      });
    }
  }

  // —— Entitlement-based monetary (seven-day, second acquisition, birthday, cart recovery, commission) ——
  for (const ent of ctx.entitlements) {
    if (ent.status !== "AVAILABLE" && ent.status !== "RESERVED") continue;
    if (ent.expiresAt && ent.expiresAt < now) continue;
    const pct = ent.benefitValue ?? 5;
    if (
      ent.benefitType === "SEVEN_DAY_REWARD" ||
      ent.benefitType === "SECOND_ACQUISITION" ||
      ent.benefitType === "BIRTHDAY_PRIVILEGE" ||
      ent.benefitType === "CART_RECOVERY" ||
      ent.benefitType === "WISHLIST_OFFER"
    ) {
      let scopeList = originalSubtotal;
      let productId: string | undefined;
      if (ent.benefitType === "WISHLIST_OFFER" && ent.benefitPayload?.productId) {
        const line = lines.find((l) => l.productId === ent.benefitPayload!.productId);
        if (!line) continue;
        scopeList = line.unitPriceCents * line.quantity;
        productId = line.productId;
      }
      const { savingsCents } = applyPercentDiscount(scopeList, pct);
      if (savingsCents <= 0) continue;
      monetaryCandidates.push({
        promotionId: ent.promotionId || ent.id,
        promotionType: ent.benefitType,
        name: ent.benefitType.replace(/_/g, " "),
        scope: productId ? "LINE" : "ORDER",
        productId,
        discountType: "PERCENT",
        discountValue: pct,
        savingsCents,
        label: `Personal reward (−${pct}%)`,
      });
    }
  }

  // Fixed-amount promotions
  for (const promo of live.filter((p) => p.discountType === "FIXED" && p.discountValue > 0)) {
    const { savingsCents } = applyFixedDiscount(originalSubtotal, promo.discountValue);
    if (savingsCents <= 0) continue;
    monetaryCandidates.push({
      promotionId: promo.id,
      promotionType: promo.promotionType,
      name: promo.name,
      scope: "ORDER",
      discountType: "FIXED",
      discountValue: promo.discountValue,
      savingsCents,
      label: `${promo.customerTitle || promo.name}`,
    });
  }

  // Redemption caps
  const capped = monetaryCandidates.filter((c) => {
    const promo = live.find((p) => p.id === c.promotionId);
    if (!promo) return true;
    if (promo.maximumRedemptions != null && (ctx.redemptionCounts[promo.id] || 0) >= promo.maximumRedemptions) {
      ineligible.push({
        promotionId: promo.id,
        promotionType: promo.promotionType,
        name: promo.name,
        reason: "This campaign has reached its redemption limit.",
      });
      return false;
    }
    if (
      input.userId &&
      promo.maximumRedemptionsPerCustomer != null &&
      (ctx.userRedemptionCounts[promo.id] || 0) >= promo.maximumRedemptionsPerCustomer
    ) {
      ineligible.push({
        promotionId: promo.id,
        promotionType: promo.promotionType,
        name: promo.name,
        reason: "You have already redeemed this offer.",
      });
      return false;
    }
    return true;
  });

  // BEST_MONETARY: one winner. For LINE-scoped Christmas, allow one line discount per product
  // then compare aggregate line-set vs order-level candidates.
  const orderCandidates = capped.filter((c) => c.scope === "ORDER");
  const lineCandidates = capped.filter((c) => c.scope === "LINE");

  // Best per product for line discounts
  const bestPerProduct = new Map<string, AppliedMonetaryDiscount>();
  for (const c of lineCandidates) {
    const key = c.productId || "";
    const prev = bestPerProduct.get(key);
    if (!prev || c.savingsCents > prev.savingsCents) bestPerProduct.set(key, c);
  }
  const lineBundle = [...bestPerProduct.values()];
  const lineBundleSavings = lineBundle.reduce((s, c) => s + c.savingsCents, 0);
  const bestOrder = selectBestMonetary(orderCandidates);

  let appliedDiscounts: AppliedMonetaryDiscount[] = [];
  if (bestOrder && bestOrder.savingsCents >= lineBundleSavings) {
    appliedDiscounts = [bestOrder];
  } else if (lineBundle.length) {
    appliedDiscounts = lineBundle;
  } else if (bestOrder) {
    appliedDiscounts = [bestOrder];
  }

  const rejected = explainRejected(capped, appliedDiscounts[0] || null);
  for (const r of rejected) {
    if (!ineligible.some((i) => i.promotionId === r.promotionId && i.reason === r.reason)) {
      ineligible.push({
        promotionId: r.promotionId,
        promotionType: "",
        name: r.name,
        reason: r.reason,
      });
    }
  }

  // Build line results
  const orderDiscount = appliedDiscounts
    .filter((d) => d.scope === "ORDER")
    .reduce((s, d) => s + d.savingsCents, 0);
  const lineDiscountMap = new Map(
    appliedDiscounts.filter((d) => d.scope === "LINE" && d.productId).map((d) => [d.productId!, d]),
  );

  const lineResults: LinePriceResult[] = lines.map((line) => {
    const list = line.unitPriceCents * line.quantity;
    const lineDisc = lineDiscountMap.get(line.productId);
    let lineSavings = lineDisc?.savingsCents ?? 0;
    // Pro-rate order discount across lines by list share
    if (orderDiscount > 0 && originalSubtotal > 0) {
      lineSavings += Math.round((orderDiscount * list) / originalSubtotal);
    }
    lineSavings = Math.min(lineSavings, list);
    let finalLine = list - lineSavings;
    if (line.minPriceCents != null) {
      finalLine = Math.max(finalLine, line.minPriceCents * line.quantity);
      lineSavings = list - finalLine;
    }
    const finalUnit = Math.round(finalLine / line.quantity);
    return {
      productId: line.productId,
      quantity: line.quantity,
      listUnitCents: line.unitPriceCents,
      finalUnitCents: finalUnit,
      lineListCents: list,
      lineFinalCents: finalLine,
      lineSavingsCents: lineSavings,
      label: lineDisc?.label,
    };
  });

  // Reconcile totals from lines to avoid rounding drift
  const subtotalAfter = lineResults.reduce((s, l) => s + l.lineFinalCents, 0);
  const artworkDiscountCents = clampCents(originalSubtotal - subtotalAfter, 0);
  const appliedBenefits = mergeBenefits(benefits, appliedDiscounts[0] || null);

  let shippingBenefit = 0;
  let finalShipping = input.shippingCents ?? null;
  const shipBenefit = appliedBenefits.find((b) => b.kind === "COMPLIMENTARY_SHIPPING");
  if (shipBenefit && input.shippingCents != null) {
    // First-acquisition shipping only when that promo won OR is still compatible (non-monetary)
    const firstWon = appliedDiscounts.some((d) => d.promotionType === "FIRST_ACQUISITION");
    const allowShip = firstWon || !appliedDiscounts.length || shipBenefit.promotionType === "FIRST_ACQUISITION";
    // Brief: allow complimentary shipping with stronger seasonal discount when combination permits
    if (allowShip || appliedDiscounts.some((d) => d.promotionType === "CHRISTMAS_ACQUISITION")) {
      shippingBenefit = input.shippingCents;
      finalShipping = 0;
      shipBenefit.amountCents = shippingBenefit;
    } else {
      // drop shipping benefit
      const idx = appliedBenefits.indexOf(shipBenefit);
      if (idx >= 0) appliedBenefits.splice(idx, 1);
    }
  }

  const taxCents = 0; // tax applied by checkout on post-discount subtotal when rules exist
  const payable =
    finalShipping == null && input.shippingCents === undefined
      ? subtotalAfter
      : subtotalAfter + (finalShipping ?? 0) + taxCents;

  const announcementPromo = live.find((p) => p.showAnnouncement && p.announcementMessage);
  const announcement = announcementPromo
    ? {
        message: announcementPromo.announcementMessage,
        href: announcementPromo.announcementHref,
        promotionId: announcementPromo.id,
      }
    : null;

  const entitlementsToReserve = appliedDiscounts
    .map((d) => ({
      entitlementId: ctx.entitlements.find((e) => e.promotionId === d.promotionId || e.id === d.promotionId)?.id,
      benefitType: String(d.promotionType),
      promotionId: d.promotionId,
    }))
    .filter((e) => e.benefitType);

  return {
    currency,
    calculatedAt: now.toISOString(),
    calculationVersion: 1,
    lines: lineResults,
    originalSubtotalCents: originalSubtotal,
    artworkDiscountCents,
    orderDiscountCents: orderDiscount,
    subtotalAfterDiscountCents: subtotalAfter,
    originalShippingCents: input.shippingCents ?? null,
    shippingBenefitCents: shippingBenefit,
    finalShippingCents: finalShipping,
    taxCents,
    payableCents: payable,
    totalSavingsCents: artworkDiscountCents + shippingBenefit,
    appliedDiscounts,
    appliedBenefits,
    ineligible,
    acquisitionProgress: buildAcquisitionProgress(unitCount),
    announcement,
    entitlementsToReserve,
  };
}

export type { PromotionType };
