import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatToman } from '@/lib/format';
import { getSessionCustomer } from '@/lib/auth';
import { getCustomerDebt, listCustomerOrders } from '@/modules/orders/service';
import { ORDER_STATUS_LABELS_FA } from '@/modules/orders/types';

export const dynamic = 'force-dynamic';

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: 'پرداخت نشده',
  pending: 'در انتظار پرداخت',
  paid: 'پرداخت شده',
  failed: 'ناموفق',
  refunded: 'بازپرداخت شده',
};

/** Invoice view derived from orders (no separate money records). */
export default async function InvoicesPage() {
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.customer) redirect('/login?next=/account/invoices');
  const orders = await listCustomerOrders(db, session.customer.id);
  const debt = await getCustomerDebt(db, session.customer.id);

  return (
    <div>
      <Heading as="h1">فاکتورها</Heading>
      <Text tone="muted" className="mt-3 text-sm leading-7">
        فاکتور هر سفارش از روی اقلام و مبالغ ثبت‌شده همان سفارش نمایش داده می‌شود؛ جزئیات کامل در صفحه سفارش است.
      </Text>
      {debt.creditLimitToman != null && (
        <div className="mt-6 rounded-xl border border-hairline bg-ivory p-5 text-sm leading-8 text-charcoal">
          مانده بدهی شما: <span className="font-extrabold">{formatToman(debt.debtToman)}</span> تومان از سقف اعتبار{' '}
          {formatToman(debt.creditLimitToman)} تومان
          {debt.monthlyQuotaToman != null && (
            <>
              {' '}· مصرف سهمیه این ماه: {formatToman(debt.monthSpentToman)} از {formatToman(debt.monthlyQuotaToman)} تومان
            </>
          )}
        </div>
      )}
      {orders.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-hairline bg-white p-8 text-center">
          <Text tone="muted">هنوز فاکتوری صادر نشده است.</Text>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/account/orders/${o.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-white p-5 transition-shadow hover:shadow-md"
              >
                <span>
                  <span className="block font-extrabold text-charcoal">
                    فاکتور سفارش <span className="font-mono text-sm ltr-id">{o.id.slice(0, 8)}</span>
                  </span>
                  <span className="mt-1 block text-sm text-stone">{formatDateFa(o.createdAt)}</span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">{ORDER_STATUS_LABELS_FA[o.status as keyof typeof ORDER_STATUS_LABELS_FA] ?? o.status}</Badge>
                  <Badge tone={o.paymentStatus === 'paid' ? 'success' : 'neutral'}>
                    {PAYMENT_LABELS[o.paymentStatus] ?? o.paymentStatus}
                  </Badge>
                  <span className="font-extrabold text-cypress">{formatToman(o.totalToman)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
