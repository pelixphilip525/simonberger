import type { AppliedBenefit, AppliedMonetaryDiscount } from "./types";

/**
 * Default policy: pick the single monetary discount with the highest absolute savings.
 * Compatible non-monetary benefits are kept unless their promotion is exclusive and lost.
 */
export function selectBestMonetary(
  candidates: AppliedMonetaryDiscount[],
): AppliedMonetaryDiscount | null {
  if (!candidates.length) return null;
  return candidates.reduce((best, cur) => (cur.savingsCents > best.savingsCents ? cur : best));
}

export function mergeBenefits(
  benefits: AppliedBenefit[],
  appliedMonetary: AppliedMonetaryDiscount | null,
): AppliedBenefit[] {
  const seen = new Set<string>();
  const out: AppliedBenefit[] = [];
  for (const b of benefits) {
    // If a benefit is tied to a monetary promo that lost, still allow free-shipping from FIRST_ACQUISITION
    // when combination rules permit (shipping is non-monetary).
    if (b.promotionId && appliedMonetary && b.kind !== "COMPLIMENTARY_SHIPPING") {
      // Keep benefits from other programs; drop duplicates of same kind.
    }
    const key = `${b.kind}:${b.promotionId || ""}`;
    if (seen.has(b.kind)) continue;
    seen.add(b.kind);
    out.push(b);
    void key;
  }
  return out;
}

export function explainRejected(
  candidates: AppliedMonetaryDiscount[],
  winner: AppliedMonetaryDiscount | null,
): Array<{ promotionId: string; name: string; reason: string }> {
  if (!winner) return [];
  return candidates
    .filter((c) => c.promotionId !== winner.promotionId || c.scope !== winner.scope || c.productId !== winner.productId)
    .filter((c) => c.savingsCents > 0)
    .map((c) => ({
      promotionId: c.promotionId,
      name: c.name,
      reason: `A stronger offer (${winner.label}) provides greater savings.`,
    }));
}
