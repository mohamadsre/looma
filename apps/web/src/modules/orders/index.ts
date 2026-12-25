/**
 * Orders module — cart/checkout lifecycle, status machine, invoicing hooks.
 * Implementation: Phase E (retail) and Phase F (wholesale quotations).
 */
export const MODULE_ID = 'orders' as const;
export const MODULE_PHASE = 'E/F' as const;

export type { OrderStatus } from './types';
export { ORDER_STATUS_LABELS_FA } from './types';
