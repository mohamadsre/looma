/**
 * Inventory truth model (Phase G).
 *
 * LOOMA uses mixed sourcing. Supplier-reported availability is NEVER shown
 * as confirmed physical stock; `availability` is always derived here.
 */
export type StockSource =
  | 'physical' // stocked in LOOMA warehouse
  | 'supplier' // available via a supplier, needs confirmation
  | 'consignment' // supplier-owned, physically at LOOMA
  | 'made_to_order' // produced on order
  | 'custom'; // custom production

export type AvailabilityStatus =
  | 'available' // verified physical stock
  | 'limited' // low verified physical stock
  | 'supplier_confirmation' // must be verified with supplier before confirming
  | 'made_to_order'
  | 'unavailable';

export const AVAILABILITY_LABELS_FA: Record<AvailabilityStatus, string> = {
  available: 'موجود',
  limited: 'موجودی محدود',
  supplier_confirmation: 'نیازمند تأیید تأمین‌کننده',
  made_to_order: 'سفارشی‌ساز',
  unavailable: 'ناموجود موقت',
};

export type LotQcStatus = 'pending' | 'passed' | 'failed';
