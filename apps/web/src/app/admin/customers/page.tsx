import Link from 'next/link';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading } from '@/components/ui/typography';
import { formatDateFa, formatNumber, formatToman } from '@/lib/format';
import { listAdminCustomers } from '@/modules/admin/service';
import {
  CUSTOMER_TYPE_LABELS_FA,
  CUSTOMER_TYPES,
  WHOLESALE_STATUS_LABELS_FA,
  type CustomerType,
  type WholesaleStatus,
} from '@/modules/customers/types';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none';

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; wholesaleStatus?: string; q?: string }>;
}) {
  const filters = await searchParams;
  const db = await getDb();
  const rows = await listAdminCustomers(db, filters);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading as="h2">مشتریان</Heading>
        <Button href="/api/admin/customers-export" variant="outline" size="sm">
          خروجی CSV همه مشتریان
        </Button>
      </div>

      <form method="get" action="/admin/customers" className="mt-6 flex flex-wrap items-end gap-3" role="search">
        <div>
          <label htmlFor="q" className="mb-1.5 block text-sm font-bold text-charcoal">جستجو</label>
          <input id="q" name="q" defaultValue={filters.q ?? ''} placeholder="نام، موبایل یا کسب‌وکار" className={inputClass} />
        </div>
        <div>
          <label htmlFor="type" className="mb-1.5 block text-sm font-bold text-charcoal">نوع مشتری</label>
          <select id="type" name="type" defaultValue={filters.type ?? ''} className={inputClass}>
            <option value="">همه</option>
            {CUSTOMER_TYPES.map((t) => (
              <option key={t} value={t}>{CUSTOMER_TYPE_LABELS_FA[t]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="wholesaleStatus" className="mb-1.5 block text-sm font-bold text-charcoal">وضعیت عمده</label>
          <select id="wholesaleStatus" name="wholesaleStatus" defaultValue={filters.wholesaleStatus ?? ''} className={inputClass}>
            <option value="">همه</option>
            {(Object.keys(WHOLESALE_STATUS_LABELS_FA) as WholesaleStatus[]).map((s) => (
              <option key={s} value={s}>{WHOLESALE_STATUS_LABELS_FA[s]}</option>
            ))}
          </select>
        </div>
        <Button type="submit" size="md">اعمال فیلتر</Button>
      </form>

      <p className="mt-5 text-sm text-stone">{formatNumber(rows.length)} مشتری یافت شد.</p>

      <div className="mt-4 overflow-x-auto rounded-xl border border-hairline bg-white">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="bg-ivory text-start text-stone">
              <th scope="col" className="px-4 py-3 font-bold">مشتری</th>
              <th scope="col" className="px-4 py-3 font-bold">نوع / وضعیت</th>
              <th scope="col" className="px-4 py-3 font-bold">شهر</th>
              <th scope="col" className="px-4 py-3 font-bold">سفارش‌ها</th>
              <th scope="col" className="px-4 py-3 font-bold">مجموع خرید</th>
              <th scope="col" className="px-4 py-3 font-bold">آخرین خرید</th>
              <th scope="col" className="px-4 py-3 font-bold">عضویت</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.customer.id} className="border-t border-hairline">
                <td className="px-4 py-3">
                  <Link href={`/admin/customers/${r.customer.id}`} className="font-bold text-charcoal hover:text-cypress">
                    {r.user?.name ?? '—'}
                  </Link>
                  <span className="block font-mono text-xs text-stone ltr-id">{r.user?.phone}</span>
                  {r.customer.businessName && <span className="block text-xs text-stone">{r.customer.businessName}</span>}
                </td>
                <td className="px-4 py-3">
                  <Badge tone="neutral">
                    {CUSTOMER_TYPE_LABELS_FA[r.customer.type as CustomerType] ?? r.customer.type}
                  </Badge>{' '}
                  {r.customer.wholesaleStatus !== 'none' && (
                    <Badge tone={r.customer.wholesaleStatus === 'approved' ? 'success' : 'demo'}>
                      {WHOLESALE_STATUS_LABELS_FA[r.customer.wholesaleStatus as WholesaleStatus] ?? r.customer.wholesaleStatus}
                    </Badge>
                  )}
                </td>
                <td className="px-4 py-3">{r.customer.city ?? '—'}</td>
                <td className="px-4 py-3">{formatNumber(Number(r.ordersCount))}</td>
                <td className="px-4 py-3 font-bold text-cypress">{formatToman(Number(r.totalSpentToman) || 0)}</td>
                <td className="px-4 py-3">{r.lastOrderAt ? formatDateFa(r.lastOrderAt) : '—'}</td>
                <td className="px-4 py-3">{formatDateFa(r.customer.createdAt)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-stone">مشتری با این فیلترها یافت نشد.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
