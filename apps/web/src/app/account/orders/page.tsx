import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateTimeFa, formatToman } from '@/lib/format';
import { getSessionCustomer } from '@/lib/auth';
import { listCustomerOrders } from '@/modules/orders/service';
import { ORDER_STATUS_LABELS_FA } from '@/modules/orders/types';

export const dynamic = 'force-dynamic';

export default async function AccountOrdersPage() {
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.customer) redirect('/login?next=/account/orders');
  const orders = await listCustomerOrders(db, session.customer.id);

  return (
    <div>
      <Heading as="h1">سفارش‌های من</Heading>
      {orders.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-hairline bg-white p-8 text-center">
          <Text tone="muted">هنوز سفارشی ثبت نشده است.</Text>
          <Link href="/shop" className="mt-4 inline-block font-bold text-cypress underline underline-offset-4">
            رفتن به فروشگاه
          </Link>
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
                    سفارش <span className="font-mono text-sm ltr-id">{o.id.slice(0, 8)}</span>
                  </span>
                  <span className="mt-1 block text-sm text-stone">{formatDateTimeFa(o.createdAt)}</span>
                </span>
                <span className="flex items-center gap-3">
                  {o.hasSupplierItems && <Badge tone="demo">نیازمند تأیید تأمین‌کننده</Badge>}
                  <Badge tone="neutral">
                    {ORDER_STATUS_LABELS_FA[o.status as keyof typeof ORDER_STATUS_LABELS_FA] ?? o.status}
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
