import type { AvailabilityStatus } from '@/modules/inventory/types';

export type { AvailabilityStatus };

/** Selling units — a product may support several; never assume one unit for all. */
export type SellingUnit = 'meter' | 'roll' | 'piece' | 'sample';

export const SELLING_UNIT_LABELS_FA: Record<SellingUnit, string> = {
  meter: 'متر',
  roll: 'طاقه',
  piece: 'قطعه',
  sample: 'نمونه',
};

/**
 * Catalog read model (Phase C/D). Fields are nullable on purpose:
 * unverified or unavailable technical data must stay null and be shown as
 * such in the UI — never guessed.
 */
export type ProductSummary = {
  id: string;
  sku: string;
  slug: string;
  nameFa: string;
  nameEn: string | null;
  categorySlug: string;
  availability: AvailabilityStatus;
  /** Retail price in integer Toman per the product's base unit, if verified. */
  basePriceToman: number | null;
  sampleAvailable: boolean;
  isDemo: boolean;
};

/** Transparent supply-chain origin (Step B §3). Badge only for looma_exclusive. */
export type SupplySourceType =
  | 'looma_exclusive'
  | 'direct_producer'
  | 'official_rep'
  | 'wholesaler'
  | 'custom_order';

export const SUPPLY_SOURCE_LABELS_FA: Record<SupplySourceType, string> = {
  looma_exclusive: 'تولید اختصاصی LOOMA',
  direct_producer: 'تأمین مستقیم از تولیدکننده',
  official_rep: 'تأمین از نماینده رسمی',
  wholesaler: 'تأمین از عمده‌فروش',
  custom_order: 'تأمین سفارشی',
};

export function supplySourceLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return SUPPLY_SOURCE_LABELS_FA[value as SupplySourceType] ?? null;
}
