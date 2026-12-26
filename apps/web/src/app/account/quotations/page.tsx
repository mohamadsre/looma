import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatToman } from '@/lib/format';
import { getSessionCustomer } from '@/lib/auth';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';
import { listCustomerQuotations } from '@/modules/wholesale/service';

export const dynamic = 'force-dynamic';

const STATUS_LABELS: Record<string, string> = {
  requested: 'در انتظار قیمت‌گذاری فروش',
  priced: 'قیمت‌گذاری شده',
  accepted: 'پذیرفته شده',
  rejected: 'رد شده',
  converted: 'تبدیل‌شده به سفارش',
};

export default async function QuotationsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const { created } = await searchParams;
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.customer) redirect('/login?next=/account/quotations');
  const list = await listCustomerQuotations(db, session.customer.id);

  return (
    <div>
      <Heading as="h1">درخواست‌های عمده و پیش‌فاکتورها</Heading>
      {created && (
        <p role="status" className="mt-5 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-bold text-success">
          درخواست استعلام ثبت شد؛ فروش پس از بررسی قیمت نهایی را اعلام می‌کند.
        </p>
      )}
      {list.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-hairline bg-white p-8 text-center">
          <Text tone="muted">هنوز درخواستی ثبت نشده است. از دکمه «استعلام سفارش عمده» در صفحه هر کالا استفاده کنید.</Text>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {list.map(({ quotation: q, items }) => (
            <li key={q.id} className="rounded-xl border border-hairline bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-stone">{formatDateFa(q.createdAt)}</p>
                <Badge tone={q.status === 'priced' ? 'success' : q.status === 'converted' ? 'success' : 'neutral'}>
                  {STATUS_LABELS[q.status] ?? q.status}
                </Badge>
              </div>
              <ul className="mt-3 space-y-1.5">
                {items.map((r, i) => (
                  <li key={i} className="flex flex-wrap justify-between gap-2 text-[15px]">
                    <span className="font-bold text-charcoal">
                      {r.product?.nameFa ?? 'کالا'}
                      <span className="ms-2 font-mono text-xs font-normal text-stone ltr-id">{r.product?.sku}</span>
                    </span>
                    <span className="text-stone">
                      {r.item?.qty.toLocaleString('fa-IR')} {r.item ? SELLING_UNIT_LABELS_FA[r.item.unit as SellingUnit] : ''}
                      {r.item?.unitPriceToman != null && (
                        <span className="ms-2 font-extrabold text-cypress">{formatToman(r.item.unitPriceToman * r.item.qty)}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              {q.totalToman != null && (
                <p className="mt-3 border-t border-hairline pt-3 text-sm">
                  جمع پیش‌فاکتور: <strong className="text-cypress">{formatToman(q.totalToman)}</strong>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
