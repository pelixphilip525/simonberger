import { prisma } from "@/lib/db";
import { calculateCommissionEstimate, getActivePricingRules } from "@/lib/commission-pricing";
import { calculateShippingFromSwitzerland, payableFromEstimateRange } from "@/lib/shipping-calc";

export type CommissionPayableQuote = {
  artworkCents: number;
  shippingCents: number;
  shippingLabel: string;
  payableCents: number;
  estimateStatus: string;
  zoneLabel: string;
};

/**
 * Always produce a payable total (artwork midpoint + CH shipping) so collectors
 * can pay immediately — no admin quote / approval gate.
 */
export async function computeCommissionPayable(input: {
  configuration: Record<string, string>;
  country: string;
}): Promise<CommissionPayableQuote> {
  const [rules, options] = await Promise.all([
    getActivePricingRules(),
    prisma.commissionOption.findMany({ where: { active: true } }).catch(() => []),
  ]);

  const byId = new Map(options.map((o) => [o.id, o.label]));
  const selectedLabels: Record<string, string | undefined> = {};
  for (const [groupKey, value] of Object.entries(input.configuration)) {
    if (!value) continue;
    if (
      groupKey === "requestType" ||
      groupKey === "sourceProductId" ||
      groupKey === "sourceProductSlug" ||
      groupKey === "sourceProductTitle"
    ) {
      continue;
    }
    selectedLabels[groupKey] = byId.get(value) || value;
  }

  const estimate = calculateCommissionEstimate(selectedLabels, rules);

  // Prefer the full estimate midpoint; otherwise sum priced breakdown lines.
  let artworkCents = payableFromEstimateRange(estimate.estimatedMinCents, estimate.estimatedMaxCents);
  if (artworkCents == null) {
    const lines = Object.values(estimate.breakdown);
    let minSum = 0;
    let maxSum = 0;
    let any = false;
    for (const line of lines) {
      if (line.minCents != null && line.maxCents != null) {
        minSum += line.minCents;
        maxSum += line.maxCents;
        any = true;
      }
    }
    artworkCents = any ? payableFromEstimateRange(minSum, maxSum) : null;
  }
  // Last resort floor so payment never blocks on admin quotation.
  if (artworkCents == null || artworkCents <= 0) {
    artworkCents = 1_500_000; // $15,000 USD
  }

  let shippingCents = 0;
  let shippingLabel = "";
  let zoneLabel = "";
  try {
    const shipping = calculateShippingFromSwitzerland(input.country || "CH", [
      { weightKg: null, widthCm: null, heightCm: null, depthCm: null, quantity: 1 },
    ]);
    shippingCents = shipping.shippingCents;
    shippingLabel = shipping.label;
    zoneLabel = shipping.zoneLabel;
  } catch {
    shippingCents = 45_000; // Europe base fallback
    shippingLabel = "Crated freight from Switzerland";
    zoneLabel = "Europe";
  }

  return {
    artworkCents,
    shippingCents,
    shippingLabel,
    payableCents: artworkCents + shippingCents,
    estimateStatus: estimate.status,
    zoneLabel,
  };
}
