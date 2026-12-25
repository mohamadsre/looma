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
