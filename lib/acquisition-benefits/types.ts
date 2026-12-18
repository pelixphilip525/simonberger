/** Stable promotion type identifiers — never use display labels as keys. */
export const PROMOTION_TYPES = [
  "CHRISTMAS_ACQUISITION",
  "FIRST_ACQUISITION",
  "MULTI_ARTWORK_ACQUISITION",
  "SEVEN_DAY_CHECKIN",
  "ART_AMBASSADOR",
  "SECOND_ACQUISITION",
  "WISHLIST_OFFER",
  "CURATED_COLLECTION",
  "CART_RECOVERY",
  "BIRTHDAY_PRIVILEGE",
  "NEW_RELEASE_PRIVILEGE",
  "ARTWORK_RESERVATION",
  "COMMISSION_UPGRADE",
  "ARTWORK_COMMISSION_PRIVILEGE",
] as const;

export type PromotionType = (typeof PROMOTION_TYPES)[number];

export type DiscountType = "PERCENT" | "FIXED" | "NONE";
export type StackingPolicy = "BEST_MONETARY" | "EXCLUSIVE" | "STACKABLE";
export type PromotionStatus = "DRAFT" | "SCHEDULED" | "ACTIVE" | "PAUSED" | "EXPIRED" | "ARCHIVED";
export type EntitlementStatus = "AVAILABLE" | "RESERVED" | "REDEEMED" | "EXPIRED" | "REVOKED" | "REVERSED";

export type EvaluationLineInput = {
  productId: string;
  quantity: number;
  unitPriceCents: number;
  title?: string;
  isUnique?: boolean;
  minPriceCents?: number | null;
  maxDiscountPct?: number | null;
};

export type EvaluationInput = {
  userId?: string | null;
  lines: EvaluationLineInput[];
  shippingCents?: number | null;
  country?: string | null;
  currency?: string;
  now?: Date;
  /** When true, evaluate as if promotions with status ACTIVE/SCHEDULED-in-window apply (preview ignores DRAFT unless includeDraft). */
  includeDraft?: boolean;
  /** Force-include specific promotion ids (admin preview). */
  forcePromotionIds?: string[];
  /**
   * Catalogue display: a signed-out visitor is treated as a first-time buyer
   * so public first-acquisition pricing can be shown. Signed-in history still applies.
   */
  forCatalogue?: boolean;
};

export type AppliedMonetaryDiscount = {
  promotionId: string;
  promotionType: PromotionType | string;
  name: string;
  scope: "LINE" | "ORDER";
  productId?: string;
  discountType: DiscountType;
  discountValue: number;
  savingsCents: number;
  label: string;
};

export type AppliedBenefit = {
  kind:
    | "COMPLIMENTARY_SHIPPING"
    | "COMPLIMENTARY_CALL"
    | "CUSTOMIZATION_WAIVER"
    | "PRIORITY_DELIVERY"
    | "RESERVATION"
    | "COMMISSION_UPGRADE"
    | "COMMISSION_DISCOUNT";
  promotionId?: string;
  promotionType?: string;
  label: string;
  amountCents?: number;
  payload?: Record<string, unknown>;
};

export type LinePriceResult = {
  productId: string;
  quantity: number;
  listUnitCents: number;
  finalUnitCents: number;
  lineListCents: number;
  lineFinalCents: number;
  lineSavingsCents: number;
  label?: string;
};

export type AcquisitionProgress = {
  eligibleUnitCount: number;
  milestones: Array<{ count: number; label: string; unlocked: boolean }>;
  message: string;
  nextHint: string | null;
};

export type IneligiblePromotion = {
  promotionId: string;
  promotionType: string;
  name: string;
  reason: string;
};

export type EvaluationResult = {
  currency: string;
  calculatedAt: string;
  calculationVersion: number;
  lines: LinePriceResult[];
  originalSubtotalCents: number;
  artworkDiscountCents: number;
  orderDiscountCents: number;
  subtotalAfterDiscountCents: number;
  originalShippingCents: number | null;
  shippingBenefitCents: number;
  finalShippingCents: number | null;
  taxCents: number;
  payableCents: number | null;
  totalSavingsCents: number;
  appliedDiscounts: AppliedMonetaryDiscount[];
  appliedBenefits: AppliedBenefit[];
  ineligible: IneligiblePromotion[];
  acquisitionProgress: AcquisitionProgress;
  announcement: { message: string; href: string | null; promotionId: string } | null;
  /** Entitlements that should be reserved at payment start. */
  entitlementsToReserve: Array<{ entitlementId?: string; benefitType: string; promotionId?: string }>;
};

export type PromotionRecord = {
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
  eligibilityRules: Record<string, unknown>;
  benefitRules: Record<string, unknown>;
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
};
