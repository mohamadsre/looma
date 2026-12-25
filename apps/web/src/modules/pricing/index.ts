/**
 * Pricing module — retail & wholesale price rules, tiered pricing by unit,
 * discounts. All amounts are integer Toman. Implementation: Phase D/F/H.
 */
export const MODULE_ID = 'pricing' as const;
export const MODULE_PHASE = 'D/F/H' as const;

/** Money is always integer Toman — never floats, never Rial. */
export type TomanAmount = number & { readonly __toman?: unique symbol };
