import type { Card } from "@/lib/catalog";
import { buildEngineContext, effectivePromotionStatus } from "@/lib/acquisition-benefits";
import { evaluateWithContext } from "@/lib/acquisition-benefits/engine";

/**
 * Attach catalogue-visible promotional pricing to product cards.
 * List price stays on `priceCents`; display the lowered amount from `discountedPriceCents`.
 */
export async function withCataloguePricing(
  cards: Card[],
  userId?: string | null,
): Promise<Card[]> {
  if (!cards.length) return cards;

  // Include SOLD works so catalogue prices still display; skip ARCHIVED.
  const candidates = cards.filter(
    (card) =>
      card.priceCents != null &&
      card.priceCents > 0 &&
      card.availability !== "ARCHIVED",
  );
  if (!candidates.length) {
    return cards.map((card) => ({
      ...card,
      discountPercent: null,
      discountedPriceCents: null,
    }));
  }

  const ctx = await buildEngineContext(userId);
  const now = new Date();
  ctx.promotions = ctx.promotions.filter((promo) => {
    if (!promo.showCatalogue) return false;
    return effectivePromotionStatus(promo.status, now, promo.startAt, promo.endAt) === "ACTIVE";
  });

  if (!ctx.promotions.length) {
    return cards.map((card) => ({
      ...card,
      discountPercent: null,
      discountedPriceCents: null,
    }));
  }

  const pricing = new Map<string, { discountPercent: number; discountedPriceCents: number }>();

  for (const card of candidates) {
    const listCents = card.priceCents!;
    const evaluation = evaluateWithContext(
      {
        userId,
        now,
        forCatalogue: true,
        lines: [
          {
            productId: card.id,
            quantity: 1,
            unitPriceCents: listCents,
            title: card.title,
            isUnique: card.isUnique,
            minPriceCents: card.minPriceCents ?? null,
            maxDiscountPct: card.maxDiscountPct ?? null,
          },
        ],
      },
      ctx,
    );

    const line = evaluation.lines[0];
    if (!line || line.lineSavingsCents <= 0 || line.finalUnitCents >= listCents) continue;

    const monetary = evaluation.appliedDiscounts.find(
      (discount) => discount.savingsCents > 0 && discount.discountType === "PERCENT",
    );
    const percent =
      monetary?.discountValue && monetary.discountValue > 0
        ? monetary.discountValue
        : Math.max(1, Math.round((line.lineSavingsCents / line.lineListCents) * 100));

    pricing.set(card.id, {
      discountPercent: percent,
      discountedPriceCents: line.finalUnitCents,
    });
  }

  return cards.map((card) => {
    const match = pricing.get(card.id);
    return {
      ...card,
      discountPercent: match?.discountPercent ?? null,
      discountedPriceCents: match?.discountedPriceCents ?? null,
    };
  });
}
