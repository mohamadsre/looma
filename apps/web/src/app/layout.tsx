import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/vazirmatn';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import './globals.css';
import { Logo } from '@/components/brand/logo';
import { JsonLd } from '@/components/seo/json-ld';
import { CompareTray } from '@/components/catalog/compare-tray';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { getDb } from '@/db/client';
import { getMenuCategories } from '@/modules/catalog/service';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.titleFa,
    template: '%s | لوما',
  },
  description: SITE.descriptionFa,
  applicationName: SITE.nameEn,
  keywords: ['شال و روسری', 'خرید شال', 'خرید روسری', 'پارچه خام روسری', 'خرید عمده روسری', 'لوما'],
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    siteName: 'لوما | LOOMA',
    title: SITE.titleFa,
    description: SITE.descriptionFa,
    url: SITE.url,
    images: [{ url: '/brand/pattern/LOOMA_Pattern_Weave_GoldOnCypress_v1.0.svg', alt: 'لوما — الگوی برند' }],
  },
  twitter: {
    card: 'summary',
    title: SITE.titleFa,
    description: SITE.descriptionFa,
  },
  robots: { index: true, follow: true },
  icons: {
    icon: '/brand/brand/LOOMA_Favicon_v1.0.svg',
  },
};

const ORGANIZATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'لوما',
  legalName: 'LOOMA Textiles',
  url: SITE.url,
  description: SITE.descriptionFa,
  slogan: SITE.taglineFa,
  logo: `${SITE.url.replace(/\/$/, '')}/brand/brand/LOOMA_Favicon_v1.0.svg`,
};

async function getCartCount(): Promise<number> {
  try {
    const { getDb } = await import('@/db/client');
    const { getOptionalCartId } = await import('./cart/actions');
    const { countCartItems } = await import('@/modules/cart/service');
    const db = await getDb();
    const cartId = await getOptionalCartId();
    return cartId ? await countCartItems(db, cartId) : 0;
  } catch {
    return 0;
  }
}

async function getIsLoggedIn(): Promise<boolean> {
  try {
    const { getDb } = await import('@/db/client');
    const { getSessionCustomer } = await import('@/lib/auth');
    const db = await getDb();
    const session = await getSessionCustomer(db).catch(() => null);
    return Boolean(session?.user);
  } catch {
    return false;
  }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [cartCount, isLoggedIn] = await Promise.all([getCartCount(), getIsLoggedIn()]);
  let categoryLinks: { label: string; href: string }[] = [];
  try {
    const menuCategories = await getMenuCategories(await getDb());
    categoryLinks = menuCategories.map((c) => ({ label: c.nameFa, href: `/shop/${c.slug}` }));
  } catch {
    categoryLinks = []; // menu must never break the layout
  }
  return (
    <html lang="fa" dir="rtl">
      <body className="flex min-h-screen flex-col bg-ivory font-fa text-charcoal">
        <JsonLd data={ORGANIZATION_JSON_LD} />
        <Header logo={<Logo className="h-11" />} cartCount={cartCount} isLoggedIn={isLoggedIn} categoryLinks={categoryLinks} />
        <main className="flex-1">{children}</main>
        <Footer />
        <CompareTray />
      </body>
    </html>
  );
}
