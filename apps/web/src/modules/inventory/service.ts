import { and, eq, inArray } from 'drizzle-orm';
import type { Db } from '@/db/client';
import { inventory, lots, products, supplierOffers } from '@/db/schema';
import type { AvailabilityStatus } from './types';

export type DerivedAvailability = {
  status: AvailabilityStatus;
  /** Verified physical qty (QC-passed lots only). Null = never display a number. */
  physicalQty: number | null;
  explanationKey:
    | 'in_stock'
    | 'low_stock'
    | 'supplier_confirmation'
    | 'made_to_order'
    | 'unavailable';
};

/**
 * Pure derivation rule (single source of truth — UI never guesses):
 * - verified physical qty > 0           -> available (low -> limited)
 * - else supplier offer present         -> supplier_confirmation
 * - else made-to-order / custom offer   -> made_to_order
 * - else                                -> unavailable
 * Supplier-reported quantities are NEVER treated as physical stock.
 */
export function deriveAvailability(input: {
  physicalQty: number;
  hasSupplierOffer: boolean;
  hasMadeToOrderOffer: boolean;
  moq: number;
}): DerivedAvailability {
  if (input.physicalQty > 0) {
    const low = input.physicalQty <= Math.max(5, input.moq);
    return {
      status: low ? 'limited' : 'available',
      physicalQty: input.physicalQty,
      explanationKey: low ? 'low_stock' : 'in_stock',
    };
  }
  if (input.hasSupplierOffer) {
    return { status: 'supplier_confirmation', physicalQty: null, explanationKey: 'supplier_confirmation' };
  }
  if (input.hasMadeToOrderOffer) {
    return { status: 'made_to_order', physicalQty: null, explanationKey: 'made_to_order' };
  }
  return { status: 'unavailable', physicalQty: null, explanationKey: 'unavailable' };
}

async function physicalQtyByProduct(db: Db, productIds: string[]): Promise<Map<string, number>> {
  const totals = new Map<string, number>();
  if (productIds.length === 0) return totals;
  const rows = await db
    .select({
      productId: inventory.productId,
      onHandQty: inventory.onHandQty,
      reservedQty: inventory.reservedQty,
      source: inventory.source,
      lotId: inventory.lotId,
      qcStatus: lots.qcStatus,
    })
    .from(inventory)
    .leftJoin(lots, eq(inventory.lotId, lots.id))
    .where(inArray(inventory.productId, productIds));
  for (const row of rows) {
    const isPhysicalSource = row.source === 'physical' || row.source === 'consignment';
    const qcOk = row.lotId === null || row.qcStatus === 'passed';
    if (isPhysicalSource && qcOk) {
      const available = Math.max(0, row.onHandQty - row.reservedQty);
      totals.set(row.productId, (totals.get(row.productId) ?? 0) + available);
    }
  }
  return totals;
}

async function offersByProduct(db: Db, productIds: string[]) {
  const map = new Map<string, { supplier: boolean; madeToOrder: boolean }>();
  if (productIds.length === 0) return map;
  const rows = await db
    .select({ productId: supplierOffers.productId, source: supplierOffers.source })
    .from(supplierOffers)
    .where(inArray(supplierOffers.productId, productIds));
  for (const row of rows) {
    const entry = map.get(row.productId) ?? { supplier: false, madeToOrder: false };
    if (row.source === 'supplier' || row.source === 'consignment') entry.supplier = true;
    if (row.source === 'made_to_order' || row.source === 'custom') entry.madeToOrder = true;
    map.set(row.productId, entry);
  }
  return map;
}

/** Batch availability for many products (catalog listings). */
export async function getAvailabilityMap(
  db: Db,
  productIds: string[],
): Promise<Map<string, DerivedAvailability>> {
  const result = new Map<string, DerivedAvailability>();
  if (productIds.length === 0) return result;
  const [qtyMap, offerMap, productRows] = await Promise.all([
    physicalQtyByProduct(db, productIds),
    offersByProduct(db, productIds),
    db.select({ id: products.id, moq: products.moq }).from(products).where(inArray(products.id, productIds)),
  ]);
  for (const p of productRows) {
    const offers = offerMap.get(p.id) ?? { supplier: false, madeToOrder: false };
    result.set(
      p.id,
      deriveAvailability({
        physicalQty: qtyMap.get(p.id) ?? 0,
        hasSupplierOffer: offers.supplier,
        hasMadeToOrderOffer: offers.madeToOrder,
        moq: p.moq,
      }),
    );
  }
  return result;
}

export async function getProductAvailability(db: Db, productId: string) {
  const map = await getAvailabilityMap(db, [productId]);
  return (
    map.get(productId) ?? deriveAvailability({ physicalQty: 0, hasSupplierOffer: false, hasMadeToOrderOffer: false, moq: 1 })
  );
}

/** QC-passed lots for traceability display (PDP/admin). */
export async function getPassedLots(db: Db, productId: string) {
  return db
    .select()
    .from(lots)
    .where(and(eq(lots.productId, productId), eq(lots.qcStatus, 'passed')));
}
