/** Integer-cents helpers — never use floats for authoritative amounts. */

export function percentOf(cents: number, pct: number): number {
  if (cents <= 0 || pct <= 0) return 0;
  return Math.round((cents * pct) / 100);
}

export function clampCents(value: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function applyPercentDiscount(
  listCents: number,
  pct: number,
  opts?: { maxDiscountCents?: number | null; minPriceCents?: number | null },
): { finalCents: number; savingsCents: number } {
  let savings = percentOf(listCents, pct);
  if (opts?.maxDiscountCents != null) {
    savings = Math.min(savings, opts.maxDiscountCents);
  }
  let finalCents = listCents - savings;
  if (opts?.minPriceCents != null && opts.minPriceCents > 0) {
    finalCents = Math.max(finalCents, opts.minPriceCents);
    savings = listCents - finalCents;
  }
  finalCents = clampCents(finalCents, 0);
  savings = clampCents(savings, 0);
  return { finalCents, savingsCents: savings };
}

export function applyFixedDiscount(
  listCents: number,
  fixedCents: number,
  opts?: { minPriceCents?: number | null },
): { finalCents: number; savingsCents: number } {
  let savings = clampCents(fixedCents, 0, listCents);
  let finalCents = listCents - savings;
  if (opts?.minPriceCents != null && opts.minPriceCents > 0) {
    finalCents = Math.max(finalCents, opts.minPriceCents);
    savings = listCents - finalCents;
  }
  return { finalCents: clampCents(finalCents, 0), savingsCents: clampCents(savings, 0) };
}
