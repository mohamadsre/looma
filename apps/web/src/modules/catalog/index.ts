/**
 * Catalog module — products, categories, search and filtering.
 * Implementation: Phase C (homepage/catalog) and Phase D (PDP/filters).
 */
export const MODULE_ID = 'catalog' as const;
export const MODULE_PHASE = 'C/D' as const;

export type {
  AvailabilityStatus,
  ProductSummary,
  SellingUnit,
} from './types';
export { SELLING_UNIT_LABELS_FA } from './types';
