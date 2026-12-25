import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { logoutAction } from '@/app/auth/actions';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/ui/container';
import { getSessionCustomer } from '@/lib/auth';
import { cn } from '@/lib/cn';

export const dynamic = 'force-dynamic';

const LINKS = [
  { href: '/account', label: 'نمایه' },
  { href: '/account/addresses', label: 'آدرس‌ها' },
  { href: '/account/orders', label: 'سفارش‌ها' },
] as const;

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.user || !session.customer) redirect('/login?next=/account');
  const { user, customer } = session;

  return (
    <Container className="py-10 lg:py-14">
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-xl border border-hairline bg-white p-5 lg:sticky lg:top-40">
          <p className="font-extrabold text-charcoal">{user.name}</p>
          <p className="mt-1 font-mono text-sm text-stone ltr-id">{user.phone}</p>
          <p className="mt-3 flex flex-wrap gap-1.5">
            {customer.type === 'wholesale' ? (
              <Badge tone={customer.wholesaleStatus === 'approved' ? 'success' : 'demo'}>
                {customer.wholesaleStatus === 'approved'
                  ? 'حساب عمده تأییدشده'
                  : customer.wholesaleStatus === 'pending'
                    ? 'درخواست عمده در انتظار بررسی'
                    : 'عمده'}
              </Badge>
            ) : (
              <Badge tone="neutral">مشتری خرده‌فروشی</Badge>
            )}
          </p>
          <nav aria-label="حساب کاربری" className="mt-5 space-y-1">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'block rounded-lg px-3 py-2.5 text-sm font-bold text-charcoal transition-colors hover:bg-ivory hover:text-cypress',
                )}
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
