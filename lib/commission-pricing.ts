import { randomUUID } from "crypto";
import { prisma } from "@/lib/db";

export type ScaleTier = "within_50" | "within_100" | "within_150" | "larger";
export type ArtworkTypeKey = "framed_portrait" | "glass_sculpture" | "glass_panel" | "special_project";

export type PriceRangeCents = {
  minCents: number;
  maxCents: number;
  customQuote?: boolean;
};

export type PercentRange = {
  minPct: number;
  maxPct: number;
  included?: boolean;
  customQuote?: boolean;
};

export type CommissionPricingRules = {
  version: number;
  status: "DRAFT" | "PUBLISHED";
  currency: string;
  roundingIncrementCents: number;
  baseMatrix: Record<ArtworkTypeKey, Record<ScaleTier, PriceRangeCents>>;
  glass: {
    clear: PercentRange;
    turquoise: PercentRange;
    studio: PercentRange;
  };
  framing: {
    black: Record<ScaleTier, PriceRangeCents>;
    none: PriceRangeCents;
    studio: { customQuote: boolean };
  };
  presentation: {
    wall: { included: boolean };
    plinth: Record<ScaleTier, PriceRangeCents>;
    siteSpecific: { customQuote: boolean };
  };
};

export type EstimationStatus =
  | "INCOMPLETE"
  | "ESTIMATE_AVAILABLE"
  | "STUDIO_REVIEW_REQUIRED"
  | "CUSTOM_QUOTATION_REQUIRED"
  | "PRICING_UNAVAILABLE";

export type BreakdownLine = {
  label: string;
  display: string;
  minCents: number | null;
  maxCents: number | null;
  included?: boolean;
  customQuote?: boolean;
};

export type CommissionEstimateResult = {
  status: EstimationStatus;
  currency: string;
  pricingVersion: number;
  pricingStatus: "DRAFT" | "PUBLISHED";
  baseMinCents: number | null;
  baseMaxCents: number | null;
  estimatedMinCents: number | null;
  estimatedMaxCents: number | null;
  rawMinCents: number | null;
  rawMaxCents: number | null;
  breakdown: {
    base: BreakdownLine;
    orientation: BreakdownLine;
    glass: BreakdownLine;
    framing: BreakdownLine;
    presentation: BreakdownLine;
  };
  unresolvedRequirements: string[];
  reviewNotices: string[];
  shippingIncluded: false;
  taxIncluded: false;
  /** True only when the configuration cannot be auto-priced and still needs a custom quote. */
  requiresStudioApproval: boolean;
};

/** Scale ladder used when extrapolating missing / legacy custom-quote tiers. */
export const SCALE_ORDER: ScaleTier[] = ["within_50", "within_100", "within_150", "larger"];
/** Approximate uplift per scale step when a tier has no explicit range. */
const SCALE_STEP_FACTOR = 1.55;
/** Premium for special / installation projects vs framed portrait proxy. */
const SPECIAL_PROJECT_FACTOR = 1.35;
/** Studio-recommended frame premium over black frame. */
const STUDIO_FRAME_FACTOR = 1.25;
/** Site-specific presentation premium over plinth. */
const SITE_SPECIFIC_FACTOR = 1.4;
/** Studio glass uplift when no explicit % is configured (vs clear). */
const STUDIO_GLASS_PCT: PercentRange = { minPct: 12, maxPct: 20 };

export const DEFAULT_PRICING_RULES: CommissionPricingRules = {
  version: 1,
  status: "PUBLISHED",
  currency: "USD",
  roundingIncrementCents: 10000, // $100
  baseMatrix: {
    // Studio-direct bands (below typical US gallery retail; shipping is separate).
    framed_portrait: {
      within_50: { minCents: 650000, maxCents: 1000000 },
      within_100: { minCents: 1000000, maxCents: 1600000 },
      within_150: { minCents: 1400000, maxCents: 2200000 },
      larger: { minCents: 2100000, maxCents: 3400000 },
    },
    glass_sculpture: {
      within_50: { minCents: 900000, maxCents: 1600000 },
      within_100: { minCents: 1500000, maxCents: 2600000 },
      within_150: { minCents: 2400000, maxCents: 4000000 },
      larger: { minCents: 3600000, maxCents: 6200000 },
    },
    glass_panel: {
      within_50: { minCents: 600000, maxCents: 950000 },
      within_100: { minCents: 950000, maxCents: 1550000 },
      within_150: { minCents: 1350000, maxCents: 2100000 },
      larger: { minCents: 2000000, maxCents: 3300000 },
    },
    special_project: {
      within_50: { minCents: 900000, maxCents: 1400000 },
      within_100: { minCents: 1400000, maxCents: 2300000 },
      within_150: { minCents: 2200000, maxCents: 3500000 },
      larger: { minCents: 3400000, maxCents: 5500000 },
    },
  },
  glass: {
    clear: { minPct: 0, maxPct: 0, included: true },
    turquoise: { minPct: 10, maxPct: 15 },
    studio: { minPct: 12, maxPct: 20 },
  },
  framing: {
    black: {
      within_50: { minCents: 45000, maxCents: 80000 },
      within_100: { minCents: 80000, maxCents: 140000 },
      within_150: { minCents: 140000, maxCents: 230000 },
      larger: { minCents: 210000, maxCents: 350000 },
    },
    none: { minCents: 0, maxCents: 0 },
    studio: { customQuote: false },
  },
  presentation: {
    wall: { included: true },
    plinth: {
      within_50: { minCents: 60000, maxCents: 110000 },
      within_100: { minCents: 110000, maxCents: 220000 },
      within_150: { minCents: 220000, maxCents: 380000 },
      larger: { minCents: 350000, maxCents: 580000 },
    },
    siteSpecific: { customQuote: false },
  },
};

function isPricedRange(entry?: PriceRangeCents | null): entry is PriceRangeCents {
  return Boolean(entry && !entry.customQuote && (entry.minCents > 0 || entry.maxCents > 0));
}

function scaleMoneyRange(entry: PriceRangeCents, factor: number): PriceRangeCents {
  return {
    minCents: Math.max(0, Math.round(entry.minCents * factor)),
    maxCents: Math.max(0, Math.round(entry.maxCents * factor)),
  };
}

const FALLBACK_BASE: Record<ScaleTier, PriceRangeCents> = {
  within_50: { minCents: 650000, maxCents: 1000000 },
  within_100: { minCents: 1000000, maxCents: 1600000 },
  within_150: { minCents: 1400000, maxCents: 2200000 },
  larger: { minCents: 2100000, maxCents: 3400000 },
};

/** Resolve a base artwork range, extrapolating from neighboring scales when needed. */
export function resolveBaseRange(
  typeKey: ArtworkTypeKey,
  scaleKey: ScaleTier,
  rules: CommissionPricingRules,
): PriceRangeCents {
  const direct = rules.baseMatrix[typeKey]?.[scaleKey];
  if (isPricedRange(direct)) return { minCents: direct.minCents, maxCents: direct.maxCents };

  const idx = SCALE_ORDER.indexOf(scaleKey);
  for (let i = idx - 1; i >= 0; i--) {
    const anchor = rules.baseMatrix[typeKey]?.[SCALE_ORDER[i]];
    if (isPricedRange(anchor)) {
      return scaleMoneyRange(anchor, Math.pow(SCALE_STEP_FACTOR, idx - i));
    }
  }
  for (let i = idx + 1; i < SCALE_ORDER.length; i++) {
    const anchor = rules.baseMatrix[typeKey]?.[SCALE_ORDER[i]];
    if (isPricedRange(anchor)) {
      return scaleMoneyRange(anchor, 1 / Math.pow(SCALE_STEP_FACTOR, i - idx));
    }
  }

  if (typeKey === "special_project") {
    return scaleMoneyRange(resolveBaseRange("framed_portrait", scaleKey, rules), SPECIAL_PROJECT_FACTOR);
  }

  return FALLBACK_BASE[scaleKey];
}

function resolveScaleAddon(
  byScale: Record<ScaleTier, PriceRangeCents>,
  scaleKey: ScaleTier,
): PriceRangeCents {
  const direct = byScale[scaleKey];
  if (isPricedRange(direct)) return { minCents: direct.minCents, maxCents: direct.maxCents };

  const idx = SCALE_ORDER.indexOf(scaleKey);
  for (let i = idx - 1; i >= 0; i--) {
    const anchor = byScale[SCALE_ORDER[i]];
    if (isPricedRange(anchor)) {
      return scaleMoneyRange(anchor, Math.pow(SCALE_STEP_FACTOR, idx - i));
    }
  }
  for (let i = idx + 1; i < SCALE_ORDER.length; i++) {
    const anchor = byScale[SCALE_ORDER[i]];
    if (isPricedRange(anchor)) {
      return scaleMoneyRange(anchor, 1 / Math.pow(SCALE_STEP_FACTOR, i - idx));
    }
  }
  return { minCents: 0, maxCents: 0 };
}

export function resolveBlackFrameRange(scaleKey: ScaleTier, rules: CommissionPricingRules): PriceRangeCents {
  return resolveScaleAddon(rules.framing.black, scaleKey);
}

export function resolvePlinthRange(scaleKey: ScaleTier, rules: CommissionPricingRules): PriceRangeCents {
  return resolveScaleAddon(rules.presentation.plinth, scaleKey);
}

export function normalizeArtworkType(label: string | undefined): ArtworkTypeKey | null {
  if (!label) return null;
  const v = label.toLowerCase();
  if (v.includes("portrait")) return "framed_portrait";
  if (v.includes("sculpture")) return "glass_sculpture";
  if (v.includes("panel")) return "glass_panel";
  if (v.includes("install") || v.includes("special")) return "special_project";
  return null;
}

export function normalizeScale(label: string | undefined): ScaleTier | null {
  if (!label) return null;
  const v = label.toLowerCase();
  // Match longer sizes first — "150" contains the substring "50".
  if (/\b150\b/.test(v) && !v.includes("larger") && !v.includes("above") && !v.includes("over")) {
    return "within_150";
  }
  if (/\b100\b/.test(v)) return "within_100";
  if (/\b50\b/.test(v)) return "within_50";
  if (v.includes("larger") || v.includes("above") || v.includes("over") || v.includes("custom")) return "larger";
  return null;
}

export function formatMoneyRange(minCents: number, maxCents: number, prefix = "$"): string {
  const minStr = Math.round(minCents / 100).toLocaleString("en-US");
  const maxStr = Math.round(maxCents / 100).toLocaleString("en-US");
  if (minStr === maxStr) return `${prefix}${minStr}`;
  return `${prefix}${minStr}–${maxStr}`;
}

export function calculateCommissionEstimate(
  selectedLabels: Record<string, string | undefined>,
  rules: CommissionPricingRules,
): CommissionEstimateResult {
  const typeLabel = selectedLabels.artworkType || selectedLabels.type;
  const scaleLabel = selectedLabels.scale || selectedLabels.size;
  const orientationLabel = selectedLabels.orientation;
  const glassLabel = selectedLabels.glass;
  const frameLabel = selectedLabels.frame || selectedLabels.framing;
  const presentationLabel = selectedLabels.presentation;

  const typeKey = normalizeArtworkType(typeLabel);
  const scaleKey = normalizeScale(scaleLabel);

  const unresolved: string[] = [];
  const reviewNotices: string[] = [];

  if (!typeKey) unresolved.push("Artwork type");
  if (!scaleKey) unresolved.push("Scale");

  // Compatibility / studio review notices
  const lType = (typeLabel || "").toLowerCase();
  const lFrame = (frameLabel || "").toLowerCase();
  const lPres = (presentationLabel || "").toLowerCase();
  const lOrient = (orientationLabel || "").toLowerCase();

  if (lType.includes("framed") && lFrame.includes("no frame")) {
    reviewNotices.push("Framed portrait selected with No frame — studio will confirm final presentation.");
  }
  if (lType.includes("framed") && lPres.includes("plinth")) {
    reviewNotices.push("Framed portrait selected with Plinth presentation — studio will confirm mounting.");
  }
  if (lType.includes("sculpture") && lPres.includes("wall")) {
    reviewNotices.push("Glass sculpture selected with Wall mounting — structural review required.");
  }
  if (lOrient.includes("free") && lPres.includes("wall")) {
    reviewNotices.push("Freestanding orientation combined with Wall mounting — studio will clarify.");
  }

  // 1. Base price — always resolve a numeric range from the rate card (extrapolate when needed)
  let baseLine: BreakdownLine = { label: "Base artwork price", display: "Select type & scale", minCents: null, maxCents: null };
  let baseMin: number | null = null;
  let baseMax: number | null = null;

  if (typeKey && scaleKey) {
    const range = resolveBaseRange(typeKey, scaleKey, rules);
    baseMin = range.minCents;
    baseMax = range.maxCents;
    baseLine = {
      label: "Base artwork price",
      display: formatMoneyRange(baseMin, baseMax),
      minCents: baseMin,
      maxCents: baseMax,
    };
  }

  // 2. Orientation
  const orientationLine: BreakdownLine = {
    label: "Orientation",
    display: orientationLabel ? "Included" : "Not selected",
    minCents: 0,
    maxCents: 0,
    included: Boolean(orientationLabel),
  };

  // 3. Glass material
  let glassLine: BreakdownLine = { label: "Glass material", display: "Not selected", minCents: 0, maxCents: 0 };
  let glassMin = 0;
  let glassMax = 0;
  if (glassLabel) {
    const g = glassLabel.toLowerCase();
    if (g.includes("clear")) {
      glassLine = { label: "Glass material", display: "Included", minCents: 0, maxCents: 0, included: true };
    } else {
      const rule =
        g.includes("turquoise")
          ? rules.glass.turquoise
          : rules.glass.studio?.minPct || rules.glass.studio?.maxPct
            ? rules.glass.studio
            : STUDIO_GLASS_PCT;
      const minPct = rule.customQuote ? STUDIO_GLASS_PCT.minPct : rule.minPct;
      const maxPct = rule.customQuote ? STUDIO_GLASS_PCT.maxPct : rule.maxPct;
      if (baseMin !== null && baseMax !== null) {
        glassMin = Math.round((baseMin * minPct) / 100);
        glassMax = Math.round((baseMax * maxPct) / 100);
        glassLine = {
          label: "Glass material",
          display: `+${formatMoneyRange(glassMin, glassMax)} (+${minPct}–${maxPct}%)`,
          minCents: glassMin,
          maxCents: glassMax,
        };
      } else {
        glassLine = { label: "Glass material", display: `+${minPct}–${maxPct}%`, minCents: null, maxCents: null };
      }
    }
  }

  // 4. Framing
  let framingLine: BreakdownLine = { label: "Framing", display: "Not selected", minCents: 0, maxCents: 0 };
  let frameMin = 0;
  let frameMax = 0;
  if (frameLabel) {
    if (lFrame.includes("no frame") || lFrame.includes("unframed")) {
      framingLine = { label: "Framing", display: "Included ($0)", minCents: 0, maxCents: 0, included: true };
    } else if (scaleKey) {
      const black = resolveBlackFrameRange(scaleKey, rules);
      const studioRecommended = !lFrame.includes("black");
      const ranged = studioRecommended ? scaleMoneyRange(black, STUDIO_FRAME_FACTOR) : black;
      frameMin = ranged.minCents;
      frameMax = ranged.maxCents;
      framingLine = {
        label: "Framing",
        display: `+${formatMoneyRange(frameMin, frameMax)}`,
        minCents: frameMin,
        maxCents: frameMax,
      };
    } else {
      framingLine = { label: "Framing", display: "Select scale", minCents: null, maxCents: null };
    }
  }

  // 5. Presentation
  let presentationLine: BreakdownLine = { label: "Presentation", display: "Not selected", minCents: 0, maxCents: 0 };
  let presMin = 0;
  let presMax = 0;
  if (presentationLabel) {
    if (lPres.includes("wall")) {
      presentationLine = { label: "Presentation", display: "Included", minCents: 0, maxCents: 0, included: true };
    } else if (scaleKey) {
      const plinth = resolvePlinthRange(scaleKey, rules);
      const siteSpecific = !lPres.includes("plinth");
      const ranged = siteSpecific ? scaleMoneyRange(plinth, SITE_SPECIFIC_FACTOR) : plinth;
      presMin = ranged.minCents;
      presMax = ranged.maxCents;
      presentationLine = {
        label: "Presentation",
        display: `+${formatMoneyRange(presMin, presMax)}`,
        minCents: presMin,
        maxCents: presMax,
      };
    } else {
      presentationLine = { label: "Presentation", display: "Select scale", minCents: null, maxCents: null };
    }
  }

  let status: EstimationStatus = "INCOMPLETE";
  let rawMinCents: number | null = null;
  let rawMaxCents: number | null = null;
  let estimatedMinCents: number | null = null;
  let estimatedMaxCents: number | null = null;

  if (baseMin !== null && baseMax !== null) {
    rawMinCents = baseMin + glassMin + frameMin + presMin;
    rawMaxCents = baseMax + glassMax + frameMax + presMax;
    const inc = rules.roundingIncrementCents || 10000;
    estimatedMinCents = Math.floor(rawMinCents / inc) * inc;
    estimatedMaxCents = Math.ceil(rawMaxCents / inc) * inc;
    status = reviewNotices.length > 0 ? "STUDIO_REVIEW_REQUIRED" : "ESTIMATE_AVAILABLE";
  }

  return {
    status,
    currency: rules.currency,
    pricingVersion: rules.version,
    pricingStatus: rules.status,
    baseMinCents: baseMin,
    baseMaxCents: baseMax,
    estimatedMinCents,
    estimatedMaxCents,
    rawMinCents,
    rawMaxCents,
    breakdown: {
      base: baseLine,
      orientation: orientationLine,
      glass: glassLine,
      framing: framingLine,
      presentation: presentationLine,
    },
    unresolvedRequirements: unresolved,
    reviewNotices,
    shippingIncluded: false,
    taxIncluded: false,
    // Rate-card estimates are payable immediately (shipping added at prepare-payment).
    requiresStudioApproval: false,
  };
}

export function getOptionPriceHint(
  groupKey: string,
  label: string,
  selectedTypeLabel: string | undefined,
  selectedScaleLabel: string | undefined,
  rules: CommissionPricingRules,
): string | null {
  const scaleKey = normalizeScale(selectedScaleLabel) || "within_50";
  const typeKey = normalizeArtworkType(selectedTypeLabel) || "framed_portrait";
  const l = label.toLowerCase();

  if (groupKey === "artworkType") {
    const tk = normalizeArtworkType(label);
    if (!tk) return null;
    const entry = resolveBaseRange(tk, scaleKey, rules);
    return formatMoneyRange(entry.minCents, entry.maxCents);
  }
  if (groupKey === "scale") {
    const sk = normalizeScale(label);
    if (!sk) return null;
    const entry = resolveBaseRange(typeKey, sk, rules);
    return formatMoneyRange(entry.minCents, entry.maxCents);
  }
  if (groupKey === "orientation") {
    return l.includes("free") ? "Included" : "Included";
  }
  if (groupKey === "glass") {
    if (l.includes("clear")) return "Included";
    if (l.includes("turquoise")) {
      return `+${rules.glass.turquoise.minPct}–${rules.glass.turquoise.maxPct}%`;
    }
    const studio = rules.glass.studio?.minPct || rules.glass.studio?.maxPct ? rules.glass.studio : STUDIO_GLASS_PCT;
    return `+${studio.minPct}–${studio.maxPct}%`;
  }
  if (groupKey === "frame") {
    if (l.includes("no frame") || l.includes("unframed")) return "Included ($0)";
    const black = resolveBlackFrameRange(scaleKey, rules);
    if (l.includes("black")) return `+${formatMoneyRange(black.minCents, black.maxCents)}`;
    const studio = scaleMoneyRange(black, STUDIO_FRAME_FACTOR);
    return `+${formatMoneyRange(studio.minCents, studio.maxCents)}`;
  }
  if (groupKey === "presentation") {
    if (l.includes("wall")) return "Included";
    const plinth = resolvePlinthRange(scaleKey, rules);
    if (l.includes("plinth")) return `+${formatMoneyRange(plinth.minCents, plinth.maxCents)}`;
    const site = scaleMoneyRange(plinth, SITE_SPECIFIC_FACTOR);
    return `+${formatMoneyRange(site.minCents, site.maxCents)}`;
  }
  return null;
}

// ---------- Persistence (auto-created table, zero migration friction) ----------

let pricingTableEnsured = false;

async function ensurePricingTables() {
  if (pricingTableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "CommissionPricingRuleSet" (
      "id" TEXT PRIMARY KEY,
      "version" INTEGER NOT NULL,
      "status" TEXT NOT NULL,
      "currency" TEXT NOT NULL DEFAULT 'USD',
      "rulesJson" JSONB NOT NULL,
      "updatedBy" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  pricingTableEnsured = true;
}

export async function getActivePricingRules(): Promise<CommissionPricingRules> {
  try {
    await ensurePricingTables();
    const rows = await prisma.$queryRaw<{ rulesJson: CommissionPricingRules }[]>`
      SELECT "rulesJson"
      FROM "CommissionPricingRuleSet"
      ORDER BY "version" DESC, "createdAt" DESC
      LIMIT 1
    `;
    if (rows[0]?.rulesJson) return rows[0].rulesJson;
  } catch {
    // Fallback to default rules if DB is unavailable
  }
  return DEFAULT_PRICING_RULES;
}

export async function savePricingRules(next: CommissionPricingRules, updatedBy: string): Promise<CommissionPricingRules> {
  await ensurePricingTables();
  const current = await getActivePricingRules();
  const version = (current?.version || 0) + 1;
  const saved: CommissionPricingRules = { ...next, version };
  await prisma.$executeRaw`
    INSERT INTO "CommissionPricingRuleSet" ("id", "version", "status", "currency", "rulesJson", "updatedBy", "createdAt")
    VALUES (${randomUUID()}, ${version}, ${saved.status}, ${saved.currency}, ${JSON.stringify(saved)}::jsonb, ${updatedBy}, NOW())
  `;
  return saved;
}
