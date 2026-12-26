import { getDb } from '@/db/client';
import { priceQuotationAction } from '../actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatNumber, formatToman } from '@/lib/format';
import { listAdminQuotations } from '@/modules/admin/service';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';

export const dynamic = 'force-dynamic';

const STATUS_LABELS: Record<string, string> = {
  requested: 'در انتظار قیمت‌گذاری',
  priced: 'قیمت‌گذاری شده',
  accepted: 'پذیرفته شده',
  rejected: 'رد شده',
  converted: 'تبدیل‌شده به سفارش',
};

export default async function AdminQuotationsPage() {
  const db = await getDb();
  const rows = await listAdminQuotations(db);

  const byQuotation = new Map<string, typeof rows>();
  for (const r of rows) {
    const arr = byQuotation.get(r.quotation.id) ?? [];
    arr.push(r);
    byQuotation.set(r.quotation.id, arr);
  }

  return (
    <div>
      <Heading as="h2">استعلام‌های عمده مشتریان</Heading>
      <Text tone="muted" className="mt-3 text-sm leading-7">
        مبلغ نهایی پیش‌فاکتور را فقط پس از بررسی موجودی و قیمت منبع وارد کنید؛ مشتری مبلغ را در پنل خود می‌بیند و هیچ پرداختی خودکار انجام نمی‌شود.
      </Text>
      {byQuotation.size === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-hairline bg-white p-8 text-center">
          <Text tone="muted">استعلامی ثبت نشده است.</Text>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {[...byQuotation.values()].map((group) => {
            const q = group[0].quotation;
            const customerName = group[0].user?.name ?? '—';
            return (
              <li key={q.id} className="rounded-xl border border-hairline bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-charcoal">
                    {customerName}
                    <span className="ms-2 text-sm font-normal text-stone">{formatDateFa(q.createdAt)}</span>
                  </p>
                  <Badge tone={q.status === 'priced' ? 'success' : 'demo'}>{STATUS_LABELS[q.status] ?? q.status}</Badge>
                </div>
                <ul className="mt-3 space-y-1.5 text-[15px]">
                  {group.map((r, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span>{r.product?.nameFa ?? 'کالا'} <span className="font-mono text-xs text-stone ltr-id">{r.product?.sku}</span></span>
                      <span className="text-stone">
                        {r.item ? `${formatNumber(r.item.qty)} ${SELLING_UNIT_LABELS_FA[r.item.unit as SellingUnit]}` : '—'}
                      </span>
                    </li>
                  ))}
                </ul>
                {q.notes && <p className="mt-3 rounded-lg bg-ivory p-3 text-sm leading-7 text-charcoal">{q.notes}</p>}
                <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-hairline pt-4">
                  {q.totalToman != null && (
                    <p className="text-sm">
                      جمع فعلی پیش‌فاکتور: <strong className="text-cypress">{formatToman(q.totalToman)}</strong>
                    </p>
                  )}
                  {(q.status === 'requested' || q.status === 'priced') && (
                    <form action={priceQuotationAction} className="flex items-end gap-2">
                      <input type="hidden" name="quotationId" value={q.id} />
                      <div>
                        <label htmlFor={`total-${q.id}`} className="mb-1.5 block text-sm font-bold text-charcoal">
                          جمع کل پیش‌فاکتور (تومان)
                        </label>
                        <input
                          id={`total-${q.id}`}
                          name="totalToman"
                          type="number"
                          min={0}
                          step={1}
                          required
                          defaultValue={q.totalToman ?? ''}
                          className="h-11 w-48 rounded-lg border border-hairline bg-white px-3 font-mono text-charcoal focus:border-gold focus:outline-none"
                        />
                      </div>
                      <Button type="submit" size="md">{q.status === 'priced' ? 'به‌روزرسانی قیمت' : 'ثبت قیمت'}</Button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
