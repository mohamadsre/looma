import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';
import { getSessionUser } from '@/lib/auth';
import { isAdminRole } from '@/modules/admin/service';

export const dynamic = 'force-dynamic';

const LINKS = [
  { href: '/admin', label: 'داشبورد' },
  { href: '/admin/customers', label: 'مشتریان' },
  { href: '/admin/products', label: 'محصولات و قیمت‌ها' },
  { href: '/admin/categories', label: 'دسته‌بندی‌ها' },
  { href: '/admin/discounts', label: 'تخفیف‌ها' },
  { href: '/admin/quotations', label: 'استعلام‌های عمده' },
  { href: '/admin/orders', label: 'سفارش‌ها' },
  { href: '/admin/suppliers', label: 'تأمین‌کنندگان' },
  { href: '/admin/articles', label: 'مجله' },
] as const;

/**
 * Admin shell — authorization is enforced HERE on the server for every
 * /admin route (role sales|admin|super_admin); UI hiding is never relied on.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const db = await getDb();
  const user = await getSessionUser(db);
  if (!user) redirect('/login?next=/admin');
  if (!isAdminRole(user.role)) {
    return (
      <Container className="py-20">
        <div className="mx-auto max-w-md rounded-xl border border-error/40 bg-white p-8 text-center">
          <Heading as="h1">دسترسی ندارید</Heading>
          <Text tone="muted" className="mt-3 leading-8">
            پنل مدیریت فقط برای نقش‌های فروش و مدیریت سیستم است. اگر فکر می‌کنید دسترسی‌تان اشتباه است، با پشتیبانی تماس بگیرید.
          </Text>
          <Link href="/account" className="mt-5 inline-block font-bold text-cypress underline underline-offset-4">
            بازگشت به حساب کاربری
          </Link>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-10 lg:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading as="h1">پنل مدیریت لوما</Heading>
          <p className="mt-1 text-sm text-stone">
            {user.name} · <span className="font-mono ltr-id">{user.phone}</span>
          </p>
        </div>
        <nav aria-label="پنل مدیریت" className="flex flex-wrap gap-2">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg border border-hairline bg-white px-4 py-2 text-sm font-bold text-charcoal transition-colors hover:border-gold hover:text-cypress"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </Container>
  );
}
