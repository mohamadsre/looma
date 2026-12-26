/** Pure pricing helpers (safe for client + server). Server resolution lives in modules/pricing/service.ts. */

export type PriceTierLike = {
  minQty: number;
  priceToman: number;
};

/**
 * Pick the applicable tier for a quantity: the tier with the greatest
 * minQty that the quantity satisfies. Null when below every minimum.
 */
export function pickTier<T extends PriceTierLike>(tiers: T[], qty: number): T | null {
  let best: T | null = null;
  for (const tier of tiers) {
    if (qty >= tier.minQty && (!best || tier.minQty > best.minQty)) best = tier;
  }
  return best;
}

/** Lowest starting price ("from X تومان") across tiers, or null. */
export function startingPriceToman(tiers: PriceTierLike[]): number | null {
  if (tiers.length === 0) return null;
  return Math.min(...tiers.map((t) => t.priceToman));
}

/** Effective order step for a unit (sample orders are always single units). */
export function effectiveOrderStep(step: number | null | undefined, unit: string): number {
  if (unit === 'sample') return 1;
  const v = Math.trunc(step ?? 1);
  return Number.isFinite(v) && v > 1 ? v : 1;
}

/** Quantity is valid when it is a positive multiple of the order step. */
export function qtySatisfiesStep(qty: number, step: number): boolean {
  return Number.isInteger(qty) && qty > 0 && (step <= 1 || qty % step === 0);
}
