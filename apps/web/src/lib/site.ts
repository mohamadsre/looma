/** Site-wide constants. No secrets belong here — see .env.example. */

export const SITE = {
  nameFa: 'لوما',
  nameEn: 'LOOMA',
  descriptor: 'LOOMA TEXTILES',
  titleFa: 'لوما | پارچه',
  descriptionFa:
    'لوما — تأمین استاندارد پارچه برای بازار ایران؛ فروش خرده و عمده، سفارش نمونه و استعلام قیمت.',
  taglineFa: 'پارچه را دقیق انتخاب کنید؛ مطمئن تأمین کنید.',
  taglineEn: 'Standardized Textile Supply',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
} as const;

export type NavLink = {
  label: string;
  href: string;
  /** Marker expanded by the Header into DB-driven category links. */
  menuSlot?: 'categories';
};

/**
 * Primary navigation. Phase B anchors point at the foundation preview
 * sections; real routes land in Phases C–F without changing these labels.
 */
export const NAV_LINKS: NavLink[] = [
  { label: 'خانه', href: '/' },
  { label: 'فروشگاه', href: '/shop' },
  // DB-driven: active root categories flagged showInMenu (admin-managed).
  { label: '', href: '', menuSlot: 'categories' },
  { label: 'تولید اختصاصی LOOMA', href: '/looma-exclusive' },
  { label: 'خرید عمده', href: '/wholesale' },
  { label: 'درباره لوما', href: '/about' },
];

/** Label used wherever demonstration content is shown (never fake data). */
export const DEMO_BADGE_LABEL = 'نمایشی';

/** Optional public sales channels. Set via env; never fabricate links. */
export const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() || null;
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || null;

export function whatsappUrl(message?: string): string | null {
  if (!WHATSAPP_NUMBER) return null;
  const digits = WHATSAPP_NUMBER.replace(/[^\d]/g, '');
  if (!digits) return null;
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Digits-only WhatsApp number for client-side deep links (null when unset). */
export const WHATSAPP_DIGITS = WHATSAPP_NUMBER ? WHATSAPP_NUMBER.replace(/[^\d]/g, '') || null : null;
