/**
 * Persian number / money formatting.
 * Money is ALWAYS integer Toman in this codebase — never floats, never "Rial".
 */
const faNumber = new Intl.NumberFormat('fa-IR');

/** 1234567 -> «۱٬۲۳۴٬۵۶۷» */
export function formatNumber(value: number): string {
  return faNumber.format(value);
}

/** 1250000 -> «۱٬۲۵۰٬۰۰۰ تومان» */
export function formatToman(value: number): string {
  return `${faNumber.format(value)} تومان`;
}

/** Quantity + Persian unit label, e.g. (12, «متر») -> «۱۲ متر» */
export function formatQuantity(value: number, unitLabelFa: string): string {
  return `${faNumber.format(value)} ${unitLabelFa}`;
}

const faDate = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' });
const faDateTime = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** Date -> «۱۴۰۴/۰۹/۰۱» */
export function formatDateFa(value: Date | string): string {
  return faDate.format(new Date(value));
}

/** DateTime -> «۱۴۰۴/۰۹/۰۱، ۱۲:۳۰» */
export function formatDateTimeFa(value: Date | string): string {
  return faDateTime.format(new Date(value));
}
