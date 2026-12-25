/**
 * Customers module — retail/wholesale accounts, addresses, RBAC roles.
 * Implementation: Phase E (accounts) and Phase F (wholesale onboarding).
 */
export const MODULE_ID = 'customers' as const;
export const MODULE_PHASE = 'E/F' as const;

export type { CustomerType, UserRole } from './types';
export { CUSTOMER_TYPE_LABELS_FA } from './types';
