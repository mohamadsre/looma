/**
 * Inventory module — lots, QC, on-hand quantities, availability derivation.
 * Supplier-reported stock is tracked separately and never merged into on-hand.
 * Implementation: Phase G.
 */
export const MODULE_ID = 'inventory' as const;
export const MODULE_PHASE = 'G' as const;

export type {
  AvailabilityStatus,
  LotQcStatus,
  StockSource,
} from './types';
export { AVAILABILITY_LABELS_FA } from './types';
