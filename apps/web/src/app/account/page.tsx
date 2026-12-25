import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa } from '@/lib/format';
import { getSessionCustomer } from '@/lib/auth';
import { CUSTOMER_TYPE_LABELS_FA, type CustomerType } from '@/modules/customers/types';
import { listCustomerOrders } from '@/modules/orders/service';
import { ORDER_STATUS_LABELS_FA } from '@/modules/orders/types';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.user || !session.customer) redirect('/login?next=/account');
  const { user, customer } = session;
  const recentOrders = (await listCustomerOrders(db, customer.id)).slice(0, 3);

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h1">نمایه کاربری</Heading>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-bold text-stone">نام</dt>
            <dd className="mt-1 font-extrabold text-charcoal">{user.name}</dd>
          </div>
          <div>
            <dt className="text-sm font-bold text-stone">شماره موبایل</dt>
            <dd className="mt-1 font-mono text-charcoal ltr-id">{user.phone}</dd>
          </div>
          <div>
            <dt className="text-sm font-bold text-stone">نوع حساب</dt>
            <dd className="mt-1">
              <Badge tone={customer.wholesaleStatus === 'approved' ? 'success' : customer.wholesaleStatus === 'pending' || customer.wholesaleStatus === 'needs_info' ? 'demo' : 'neutral'}>
                {CUSTOMER_TYPE_LABELS_FA[customer.type as CustomerType] ?? customer.type}
                {customer.wholesaleStatus === 'approved' && ' — عمده تأییدشده'}
                {customer.wholesaleStatus === 'pending' && ' — در انتظار بررسی'}
                {customer.wholesaleStatus === 'needs_info' && ' — نیازمند تکمیل اطلاعات'}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="text-sm font-bold text-stone">عضویت از</dt>
            <dd className="mt-1 text-charcoal">{formatDateFa(user.createdAt)}</dd>
          </div>
          {customer.businessName && (
            <div>
              <dt className="text-sm font-bold text-stone">نام کسب‌وکار</dt>
              <dd className="mt-1 text-charcoal">{customer.businessName}</dd>
            </div>
          )}
        </dl>
        {customer.type !== 'wholesale' && (
          <p className="mt-5 rounded-lg bg-ivory px-4 py-3 text-sm leading-7 text-stone">
            برای خرید عمده با قیمت طاقه‌ای، پس از تکمیل فاز عمده (F) درخواست دسترسی تجاری ثبت کنید.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-hairline bg-white p-6">
        <div className="flex items-center justify-between">
          <Heading as="h3">سفارش‌های اخیر</Heading>
          <Link href="/account/orders" className="text-sm font-bold text-cypress underline underline-offset-4">
            همه سفارش‌ها
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <Text tone="muted" className="mt-4 text-sm">
            هنوز سفارشی ثبت نشده است.
          </Text>
        ) : (
          <ul className="mt-4 divide-y divide-hairline">
            {recentOrders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <Link href={`/account/orders/${o.id}`} className="font-bold text-charcoal hover:text-cypress">
                  سفارش {formatDateFa(o.createdAt)}
                </Link>
                <Badge tone={o.status === 'supplier_verification' ? 'demo' : 'neutral'}>
                  {ORDER_STATUS_LABELS_FA[o.status as keyof typeof ORDER_STATUS_LABELS_FA] ?? o.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
