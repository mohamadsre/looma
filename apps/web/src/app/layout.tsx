import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/vazirmatn';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import './globals.css';
import { Logo } from '@/components/brand/logo';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: {
    default: SITE.titleFa,
    template: '%s | لوما',
  },
  description: SITE.descriptionFa,
  applicationName: SITE.nameEn,
  icons: {
    icon: '/brand/brand/LOOMA_Favicon_v1.0.svg',
  },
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
  return (
    <html lang="fa" dir="rtl">
      <body className="flex min-h-screen flex-col bg-ivory font-fa text-charcoal">
        <Header logo={<Logo className="h-11" />} cartCount={cartCount} isLoggedIn={isLoggedIn} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
