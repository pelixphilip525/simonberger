import { describe, expect, it } from "vitest";
import { evaluateWithContext, type EngineContext } from "./engine";
import type { PromotionRecord } from "./types";

function promo(partial: Partial<PromotionRecord> & Pick<PromotionRecord, "id" | "promotionType" | "name">): PromotionRecord {
  return {
    slug: partial.slug || partial.id,
    description: "",
    customerTitle: partial.customerTitle || partial.name,
    customerDescription: "",
    discountType: partial.discountType || "PERCENT",
    discountValue: partial.discountValue ?? 0,
    startAt: partial.startAt ?? null,
    endAt: partial.endAt ?? null,
    timezone: "UTC",
    status: partial.status || "ACTIVE",
    priority: 0,
    stackingPolicy: "BEST_MONETARY",
    eligibilityRules: {},
    benefitRules: partial.benefitRules || {},
    maximumDiscountAmountCents: partial.maximumDiscountAmountCents ?? null,
    maximumRedemptions: null,
    maximumRedemptionsPerCustomer: null,
    showAnnouncement: false,
    showHomepage: true,
    showCatalogue: true,
    showProductPage: true,
    showAccount: true,
    announcementMessage: "",
    announcementHref: null,
    products: partial.products || [],
    ...partial,
  };
}

const emptyCtx = (promotions: PromotionRecord[], overrides?: Partial<EngineContext>): EngineContext => ({
  promotions,
  hasPaidOrder: false,
  ambassadorActive: false,
  ambassadorDiscountPct: 10,
  entitlements: [],
  redemptionCounts: {},
  userRedemptionCounts: {},
  ...overrides,
});

describe("AcquisitionBenefits engine", () => {
  it("Test A — first purchase 30% + complimentary shipping", () => {
    const first = promo({
      id: "first",
      promotionType: "FIRST_ACQUISITION",
      name: "First",
      discountValue: 30,
      benefitRules: { complimentaryShipping: true },
    });
    const result = evaluateWithContext(
      {
        userId: "u1",
        lines: [{ productId: "p1", quantity: 1, unitPriceCents: 1_000_000 }],
        shippingCents: 50_000,
      },
      emptyCtx([first]),
    );
    expect(result.subtotalAfterDiscountCents).toBe(700_000);
    expect(result.finalShippingCents).toBe(0);
    expect(result.shippingBenefitCents).toBe(50_000);
    expect(result.payableCents).toBe(700_000);
  });

  it("Test B — three artworks get 10% multi discount + service benefits", () => {
    const multi = promo({
      id: "multi",
      promotionType: "MULTI_ARTWORK_ACQUISITION",
      name: "Multi",
      discountValue: 10,
      benefitRules: { quantityDiscountAt: 3, serviceBenefitsAt: 2 },
    });
    const result = evaluateWithContext(
      {
        userId: "u1",
        lines: [
          { productId: "a", quantity: 1, unitPriceCents: 500_000 },
          { productId: "b", quantity: 1, unitPriceCents: 500_000 },
          { productId: "c", quantity: 1, unitPriceCents: 500_000 },
        ],
      },
      emptyCtx([multi], { hasPaidOrder: true }),
    );
    expect(result.originalSubtotalCents).toBe(1_500_000);
    expect(result.subtotalAfterDiscountCents).toBe(1_350_000);
    expect(result.appliedBenefits.some((b) => b.kind === "COMPLIMENTARY_CALL")).toBe(true);
    expect(result.appliedBenefits.some((b) => b.kind === "CUSTOMIZATION_WAIVER")).toBe(true);
    expect(result.acquisitionProgress.eligibleUnitCount).toBe(3);
  });

  it("Test C — Christmas 40% beats first 30% (no stacking)", () => {
    const christmas = promo({
      id: "xmas",
      promotionType: "CHRISTMAS_ACQUISITION",
      name: "Christmas",
      discountValue: 40,
      products: [{ productId: "p1", discountOverride: 40, maximumDiscountOverrideCents: null, enabled: true }],
    });
    const first = promo({
      id: "first",
      promotionType: "FIRST_ACQUISITION",
      name: "First",
      discountValue: 30,
      benefitRules: { complimentaryShipping: true },
    });
    const result = evaluateWithContext(
      {
        userId: "u1",
        lines: [{ productId: "p1", quantity: 1, unitPriceCents: 1_000_000 }],
        shippingCents: 50_000,
      },
      emptyCtx([christmas, first]),
    );
    expect(result.subtotalAfterDiscountCents).toBe(600_000);
    expect(result.appliedDiscounts.some((d) => d.promotionType === "CHRISTMAS_ACQUISITION")).toBe(true);
    expect(result.appliedDiscounts.some((d) => d.promotionType === "FIRST_ACQUISITION")).toBe(false);
    // Shipping benefit may still combine as non-monetary with seasonal winner
    expect(result.finalShippingCents).toBe(0);
  });

  it("ignores DRAFT promotions", () => {
    const draft = promo({
      id: "draft",
      promotionType: "FIRST_ACQUISITION",
      name: "First",
      discountValue: 30,
      status: "DRAFT",
    });
    const result = evaluateWithContext(
      {
        userId: "u1",
        lines: [{ productId: "p1", quantity: 1, unitPriceCents: 1_000_000 }],
      },
      emptyCtx([draft]),
    );
    expect(result.subtotalAfterDiscountCents).toBe(1_000_000);
    expect(result.appliedDiscounts).toHaveLength(0);
  });

  it("respects schedule end date", () => {
    const expired = promo({
      id: "xmas",
      promotionType: "CHRISTMAS_ACQUISITION",
      name: "Christmas",
      discountValue: 40,
      status: "ACTIVE",
      startAt: new Date("2020-01-01"),
      endAt: new Date("2020-12-31"),
      products: [],
    });
    const result = evaluateWithContext(
      {
        lines: [{ productId: "p1", quantity: 1, unitPriceCents: 1_000_000 }],
        now: new Date("2026-12-15"),
      },
      emptyCtx([expired]),
    );
    expect(result.appliedDiscounts).toHaveLength(0);
  });

  it("seven-day entitlement applies 5%", () => {
    const result = evaluateWithContext(
      {
        userId: "u1",
        lines: [{ productId: "p1", quantity: 1, unitPriceCents: 1_000_000 }],
      },
      emptyCtx([], {
        hasPaidOrder: true,
        entitlements: [
          {
            id: "e1",
            benefitType: "SEVEN_DAY_REWARD",
            promotionId: null,
            benefitValue: 5,
            status: "AVAILABLE",
            expiresAt: new Date(Date.now() + 86400000),
          },
        ],
      }),
    );
    expect(result.subtotalAfterDiscountCents).toBe(950_000);
  });
});
