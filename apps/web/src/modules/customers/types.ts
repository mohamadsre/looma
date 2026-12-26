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
  | 'organization'
  | 'representative';

export const CUSTOMER_TYPES: CustomerType[] = [
  'retail',
  'professional',
  'wholesale',
  'manufacturer',
  'organization',
  'representative',
];

export const CUSTOMER_TYPE_LABELS_FA: Record<CustomerType, string> = {
  retail: 'مشتری عادی',
  professional: 'خیاط / مزون',
  wholesale: 'فروشگاه / عمده‌فروش',
  manufacturer: 'تولیدکننده',
  organization: 'سازمان / شرکت',
  representative: 'نماینده فروش',
};

/** Types that need approval before wholesale pricing unlocks. */
export const B2B_TYPES: CustomerType[] = ['wholesale', 'manufacturer', 'organization', 'representative'];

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

/**
 * Background account levels (owner brief, System 3). Levels never change
 * the UI — they only drive server-side pricing audience, credit terms and
 * a discreet dashboard label:
 * - سطح ۱ مشتری عادی (public/retail pricing)
 * - سطح ۲ همکار (approved business: partner/professional/wholesale pricing)
 * - سطح ۳ نماینده فروش (approved representative: special terms + credit)
 */
export type AccountLevel = 1 | 2 | 3;

export const ACCOUNT_LEVEL_LABELS_FA: Record<AccountLevel, string> = {
  1: 'مشتری عادی',
  2: 'همکار',
  3: 'نماینده فروش',
};
