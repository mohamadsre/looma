import { and, eq } from 'drizzle-orm';
import type { Db } from '@/db/client';
import { customerPrices, priceTiers } from '@/db/schema';
import type { SellingUnit } from '@/modules/catalog/types';

export type Audience = 'retail' | 'professional' | 'wholesale';

import { pickTier } from '@/lib/pricing-core';

export type { PriceTierLike } from '@/lib/pricing-core';
export { pickTier, startingPriceToman } from '@/lib/pricing-core';

async function loadTiers(
  db: Db,
  productId: string,
  audience: Audience,
  unit: SellingUnit,
) {
  return db
    .select()
    .from(priceTiers)
    .where(
      and(
        eq(priceTiers.productId, productId),
        eq(priceTiers.audience, audience),
        eq(priceTiers.unit, unit),
      ),
    );
}

/**
 * Server-side unit price resolution — the ONLY way prices are computed.
 * Order: authorized per-customer price → audience tier for qty.
 * Returns null when no price is configured for the unit/qty.
 */
export async function resolveUnitPrice(
  db: Db,
  args: {
    productId: string;
    audience: Audience;
    unit: SellingUnit;
    qty: number;
    customerId?: string | null;
  },
): Promise<number | null> {
  if (args.customerId) {
    const [override] = await db
      .select()
      .from(customerPrices)
      .where(
        and(
          eq(customerPrices.customerId, args.customerId),
          eq(customerPrices.productId, args.productId),
          eq(customerPrices.unit, args.unit),
        ),
      )
      .limit(1);
    if (override) return override.priceToman;
  }
  const tiers = await loadTiers(db, args.productId, args.audience, args.unit);
  return pickTier(tiers, args.qty)?.priceToman ?? null;
}

/** All tiers for a product (optionally one audience/unit) — PDP tier tables. */
export async function getProductTiers(
  db: Db,
  productId: string,
  audience?: Audience,
  unit?: SellingUnit,
) {
  const rows: (typeof priceTiers.$inferSelect)[] = await db
    .select()
    .from(priceTiers)
    .where(eq(priceTiers.productId, productId));
  return rows.filter(
    (r) =>
      (!audience || r.audience === audience) && (!unit || r.unit === unit),
  );
}
