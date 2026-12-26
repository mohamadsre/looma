import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatNumber, formatToman } from '@/lib/format';
import { listCustomerPrices } from '@/modules/admin/service';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';
import { accountLevelForCustomer } from '@/modules/customers/service';
import { getCustomerDebt } from '@/modules/orders/service';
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
  const level = accountLevelForCustomer(customer);
  const debt = await getCustomerDebt(db, customer.id);
  const specialPrices = await listCustomerPrices(db, customer.id);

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
                {customer.wholesaleStatus === 'approved' && 'حساب شما تأیید شده — '}
                {customer.wholesaleStatus === 'pending' && 'در انتظار بررسی — '}
                {customer.wholesaleStatus === 'needs_info' && 'نیازمند تکمیل اطلاعات — '}
                سطح {formatNumber(level.level)} {level.labelFa}
              </Badge>
              <span className="ms-2 text-sm text-stone">
                {CUSTOMER_TYPE_LABELS_FA[customer.type as CustomerType] ?? customer.type}
              </span>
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
        {customer.type !== 'retail' && customer.wholesaleStatus !== 'approved' && (
          <p className="mt-5 rounded-lg bg-ivory px-4 py-3 text-sm leading-7 text-stone">
            حساب تجاری شما در حال بررسی است؛ پس از تأیید مدیریت، قیمت‌های همکاری و خرید عمده در همین فروشگاه فعال می‌شود.{' '}
            <Link href="/account/business" className="font-bold text-cypress underline underline-offset-4">
              تکمیل اطلاعات کسب‌وکار
            </Link>
          </p>
        )}
        {customer.type === 'retail' && (
          <p className="mt-5 rounded-lg bg-ivory px-4 py-3 text-sm leading-7 text-stone">
            برای خرید با قیمت‌های حرفه‌ای و عمده، اطلاعات کسب‌وکار خود را تکمیل کنید تا پس از تأیید مدیریت فعال شود.{' '}
            <Link href="/account/business" className="font-bold text-cypress underline underline-offset-4">
              تکمیل اطلاعات کسب‌وکار
            </Link>
          </p>
        )}
      </div>

      {debt.creditLimitToman != null && (
        <div className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">اعتبار و بدهی</Heading>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-sm font-bold text-stone">مانده بدهی</dt>
              <dd className="mt-1 text-base font-extrabold text-charcoal">{formatToman(debt.debtToman)}</dd>
            </div>
            <div>
              <dt className="text-sm font-bold text-stone">سقف اعتبار</dt>
              <dd className="mt-1 font-bold text-charcoal">{formatToman(debt.creditLimitToman)}</dd>
            </div>
            {debt.monthlyQuotaToman != null && (
              <div>
                <dt className="text-sm font-bold text-stone">سهمیه خرید این ماه</dt>
                <dd className="mt-1 font-bold text-charcoal">
                  {formatToman(debt.monthSpentToman)} از {formatToman(debt.monthlyQuotaToman)}
                </dd>
              </div>
            )}
          </dl>
          {customer.creditTermsFa && (
            <p className="mt-3 text-sm leading-7 text-stone">شرایط اختصاصی شما: {customer.creditTermsFa}</p>
          )}
        </div>
      )}

      {specialPrices.length > 0 && (
        <div className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">قیمت‌های اختصاصی شما</Heading>
          <ul className="mt-4 divide-y divide-hairline">
            {specialPrices.map(({ price, product }) => (
              <li key={price.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <Link href={`/products/${product.slug}`} className="font-bold text-charcoal hover:text-cypress">
                  {product.nameFa}
                </Link>
                <span className="text-stone">
                  هر {SELLING_UNIT_LABELS_FA[price.unit as SellingUnit] ?? price.unit}:{' '}
                  <span className="font-extrabold text-cypress">{formatToman(price.priceToman)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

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
