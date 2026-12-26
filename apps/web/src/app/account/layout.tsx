import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { logoutAction } from '@/app/auth/actions';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/ui/container';
import { getSessionCustomer } from '@/lib/auth';
import { CUSTOMER_TYPE_LABELS_FA, type CustomerType } from '@/modules/customers/types';

export const dynamic = 'force-dynamic';

const BASE_LINKS = [
  { href: '/account', label: 'داشبورد' },
  { href: '/account/addresses', label: 'آدرس‌ها' },
  { href: '/account/orders', label: 'سفارش‌ها' },
  { href: '/account/invoices', label: 'فاکتورها' },
  { href: '/account/favorites', label: 'علاقه‌مندی‌ها' },
] as const;

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.user || !session.customer) redirect('/login?next=/account');
  const { user, customer } = session;

  const showBusiness = customer.type !== 'retail' || customer.wholesaleStatus !== 'none';
  const links = showBusiness
    ? [
        ...BASE_LINKS,
        { href: '/account/business', label: 'پروفایل کسب‌وکار' },
        { href: '/account/quotations', label: 'درخواست‌های عمده' },
      ]
    : [...BASE_LINKS];

  return (
    <Container className="py-10 lg:py-14">
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-xl border border-hairline bg-white p-5 lg:sticky lg:top-40">
          <p className="font-extrabold text-charcoal">{user.name}</p>
          <p className="mt-1 font-mono text-sm text-stone ltr-id">{user.phone}</p>
          <p className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="neutral">{CUSTOMER_TYPE_LABELS_FA[customer.type as CustomerType] ?? customer.type}</Badge>
            {customer.wholesaleStatus === 'approved' && <Badge tone="success">عمده تأییدشده</Badge>}
            {customer.wholesaleStatus === 'pending' && <Badge tone="demo">در انتظار بررسی عمده</Badge>}
            {customer.wholesaleStatus === 'needs_info' && <Badge tone="demo">نیازمند تکمیل اطلاعات</Badge>}
            {customer.wholesaleStatus === 'rejected' && <Badge tone="neutral">درخواست عمده رد شده</Badge>}
          </p>
          {customer.businessName && <p className="mt-2 text-sm font-bold text-charcoal">{customer.businessName}</p>}
          <nav aria-label="حساب کاربری" className="mt-5 space-y-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block rounded-lg px-3 py-2.5 text-sm font-bold text-charcoal transition-colors hover:bg-ivory hover:text-cypress"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <form action={logoutAction} className="mt-4 border-t border-hairline pt-4">
            <button type="submit" className="w-full rounded-lg px-3 py-2.5 text-start text-sm font-bold text-error transition-colors hover:bg-error/10">
              خروج از حساب
            </button>
          </form>
        </aside>
        <section>{children}</section>
      </div>
    </Container>
  );
}
