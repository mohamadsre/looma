/** Order state machine (implemented in Phase E, supplier flow in Phase G). */
export type OrderStatus =
  | 'pending_payment'
  | 'supplier_verification' // supplier-sourced orders must pass verification first
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export const ORDER_STATUS_LABELS_FA: Record<OrderStatus, string> = {
  pending_payment: 'در انتظار پرداخت',
  supplier_verification: 'در حال تأیید تأمین و قیمت',
  confirmed: 'تأیید شده',
  processing: 'در حال آماده‌سازی',
  shipped: 'ارسال شده',
  delivered: 'تحویل شده',
  cancelled: 'لغو شده',
  refunded: 'بازپرداخت شده',
};
