import Link from 'next/link';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatNumber } from '@/lib/format';
import { getCategories } from '@/modules/catalog/service';
import { SUPPLY_SOURCE_LABELS_FA, type SupplySourceType } from '@/modules/catalog/types';
import { listAdminProducts } from '@/modules/admin/service';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none';

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoryId?: string; status?: string }>;
}) {
  const filters = await searchParams;
  const db = await getDb();
  const [rows, categories] = await Promise.all([
    listAdminProducts(db, filters),
    getCategories(db),
  ]);

  return (
    <div>
      <Heading as="h2">محصولات</Heading>
      <Text tone="muted" className="mt-2 text-sm leading-7">
        مشخصات، پلکان‌های قیمت (خرده/حرفه‌ای/عمده)، لات‌ها و کنترل کیفیت هر کالا را از این بخش مدیریت کنید. همه تغییرات Audit Log ثبت می‌شود.
      </Text>

      <form method="get" action="/admin/products" className="mt-6 flex flex-wrap items-end gap-3" role="search">
        <div>
          <label htmlFor="q" className="mb-1.5 block text-sm font-bold text-charcoal">جستجو</label>
          <input id="q" name="q" defaultValue={filters.q ?? ''} placeholder="نام یا SKU" className={inputClass} />
        </div>
        <div>
          <label htmlFor="categoryId" className="mb-1.5 block text-sm font-bold text-charcoal">دسته</label>
          <select id="categoryId" name="categoryId" defaultValue={filters.categoryId ?? ''} className={inputClass}>
            <option value="">همه دسته‌ها</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.nameFa}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="mb-1.5 block text-sm font-bold text-charcoal">وضعیت</label>
          <select id="status" name="status" defaultValue={filters.status ?? ''} className={inputClass}>
            <option value="">همه</option>
            <option value="active">فعال</option>
            <option value="draft">پیش‌نویس</option>
            <option value="archived">بایگانی</option>
          </select>
        </div>
        <Button type="submit" size="md">اعمال فیلتر</Button>
      </form>

      <p className="mt-5 text-sm text-stone">{formatNumber(rows.length)} کالا یافت شد.</p>

      <div className="mt-4 overflow-x-auto rounded-xl border border-hairline bg-white">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="bg-ivory text-start text-stone">
              <th scope="col" className="px-4 py-3 font-bold">کالا</th>
              <th scope="col" className="px-4 py-3 font-bold">دسته</th>
              <th scope="col" className="px-4 py-3 font-bold">منشأ تأمین</th>
              <th scope="col" className="px-4 py-3 font-bold">وضعیت</th>
              <th scope="col" className="px-4 py-3 font-bold">حداقل سفارش</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ product: p, categoryNameFa }) => (
              <tr key={p.id} className="border-t border-hairline">
                <td className="px-4 py-3">
                  <Link href={`/admin/products/${p.id}`} className="font-bold text-charcoal hover:text-cypress">
                    {p.nameFa}
                  </Link>
                  <span className="block font-mono text-xs text-stone ltr-id">{p.sku}</span>
                </td>
                <td className="px-4 py-3">{categoryNameFa ?? '—'}</td>
                <td className="px-4 py-3">
                  {p.supplySourceType === 'looma_exclusive' ? (
                    <Badge tone="success">تولید اختصاصی LOOMA</Badge>
                  ) : (
                    SUPPLY_SOURCE_LABELS_FA[p.supplySourceType as SupplySourceType] ?? 'ثبت نشده'
                  )}
                  {p.isDemo && <span className="ms-2"><Badge tone="demo">نمایشی</Badge></span>}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={p.status === 'active' ? 'success' : 'neutral'}>
                    {p.status === 'active' ? 'فعال' : p.status === 'draft' ? 'پیش‌نویس' : 'بایگانی'}
                  </Badge>
                </td>
                <td className="px-4 py-3">{formatNumber(p.moq)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-stone">کالایی با این فیلترها یافت نشد.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
