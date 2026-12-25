/**
 * Customer segmentation (Unified Commerce Step B §1).
 * One account / one panel; type + approval status drive pricing audience
 * and which panel sections are available.
 */
export type CustomerType =
  | 'retail'
  | 'professional'
  | 'wholesale'
  | 'manufacturer'
  | 'organization';

export const CUSTOMER_TYPES: CustomerType[] = [
  'retail',
  'professional',
  'wholesale',
  'manufacturer',
  'organization',
];

export const CUSTOMER_TYPE_LABELS_FA: Record<CustomerType, string> = {
  retail: 'مشتری عادی',
  professional: 'خیاط / مزون',
  wholesale: 'فروشگاه / عمده‌فروش',
  manufacturer: 'تولیدکننده',
  organization: 'سازمان / شرکت',
};

/** Types that need approval before wholesale pricing unlocks. */
export const B2B_TYPES: CustomerType[] = ['wholesale', 'manufacturer', 'organization'];

export type WholesaleStatus = 'none' | 'pending' | 'approved' | 'rejected' | 'needs_info';

export const WHOLESALE_STATUS_LABELS_FA: Record<WholesaleStatus, string> = {
  none: 'ثبت نشده',
  pending: 'در انتظار بررسی',
  approved: 'تأییدشده',
  rejected: 'ردشده',
  needs_info: 'نیازمند اطلاعات تکمیلی',
};

/** RBAC roles (enforced server-side in admin). */
export type UserRole =
  | 'customer'
  | 'wholesale'
  | 'sales'
  | 'admin'
  | 'super_admin';
