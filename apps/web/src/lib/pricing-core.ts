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
