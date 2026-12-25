export type CustomerType = 'retail' | 'wholesale';

export const CUSTOMER_TYPE_LABELS_FA: Record<CustomerType, string> = {
  retail: 'مشتری خرده‌فروشی',
  wholesale: 'مشتری عمده',
};

/** RBAC roles (enforced from Phase E/H). */
export type UserRole =
  | 'customer'
  | 'wholesale'
  | 'sales'
  | 'admin'
  | 'super_admin';
