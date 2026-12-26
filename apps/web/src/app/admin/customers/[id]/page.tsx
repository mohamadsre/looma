import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db/client';
import { addNoteAction, deleteCustomerPriceAction, setClassificationAction, setCreditTermsAction, setCustomerPriceAction } from '../../actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatDateTimeFa, formatNumber, formatToman } from '@/lib/format';
import { getAdminCustomer, listCustomerPrices } from '@/modules/admin/service';
import { listProducts } from '@/modules/catalog/service';
import { accountLevelForCustomer } from '@/modules/customers/service';
import { getCustomerDebt } from '@/modules/orders/service';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';
import {
  CUSTOMER_TYPE_LABELS_FA,
  CUSTOMER_TYPES,
  WHOLESALE_STATUS_LABELS_FA,
  type WholesaleStatus,
} from '@/modules/customers/types';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';

export default async function AdminCustomerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const db = await getDb();
  const detail = await getAdminCustomer(db, id);
  if (!detail) notFound();
  const { customer: c, user, orders, notes } = detail;
  const customerPrices = await listCustomerPrices(db, c.id);
  const { items: productOptions } = await listProducts(db, { pageSize: 100 });
  const level = accountLevelForCustomer(c);
  const debt = await getCustomerDebt(db, c.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Heading as="h2">{user?.name ?? 'مشتری'}</Heading>
        <Badge tone="neutral">{CUSTOMER_TYPE_LABELS_FA[c.type as keyof typeof CUSTOMER_TYPE_LABELS_FA] ?? c.type}</Badge>
        {c.wholesaleStatus !== 'none' && (
          <Badge tone={c.wholesaleStatus === 'approved' ? 'success' : 'demo'}>
            {WHOLESALE_STATUS_LABELS_FA[c.wholesaleStatus as WholesaleStatus] ?? c.wholesaleStatus}
          </Badge>
        )}
        <Badge tone="neutral">سطح {formatNumber(level.level)} — {level.labelFa}</Badge>
      </div>

      {error === 'min_price' && (
        <p role="alert" className="rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          قیمت اختصاصی واردشده کمتر از حداقل قیمت مجاز فروش آن کالا است و ذخیره نشد.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-label="طبقه‌بندی مشتری" className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">طبقه‌بندی و دسترسی عمده</Heading>
          <Text tone="muted" className="mt-2 text-sm leading-7">
            تغییر نوع مشتری یا وضعیت عمده با ثبت در Audit Log انجام می‌شود و قیمت‌های هر پلکان بلافاصله بر اساس وضعیت جدید محاسبه خواهند شد.
          </Text>
          <form action={setClassificationAction} className="mt-5 grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="customerId" value={c.id} />
            <div>
              <label htmlFor="type" className={labelClass}>نوع مشتری</label>
              <select id="type" name="type" defaultValue={c.type} className={inputClass}>
                {CUSTOMER_TYPES.map((t) => (
                  <option key={t} value={t}>{CUSTOMER_TYPE_LABELS_FA[t]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wholesaleStatus" className={labelClass}>وضعیت عمده</label>
              <select id="wholesaleStatus" name="wholesaleStatus" defaultValue={c.wholesaleStatus} className={inputClass}>
                {(Object.keys(WHOLESALE_STATUS_LABELS_FA) as WholesaleStatus[]).map((s) => (
                  <option key={s} value={s}>{WHOLESALE_STATUS_LABELS_FA[s]}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">ثبت تغییرات</Button>
            </div>
          </form>
          <dl className="mt-6 grid gap-3 border-t border-hairline pt-5 text-sm sm:grid-cols-2">
            <div><dt className="font-bold text-stone">موبایل</dt><dd className="mt-1 font-mono ltr-id">{user?.phone ?? '—'}</dd></div>
            <div><dt className="font-bold text-stone">شهر</dt><dd className="mt-1">{c.city ?? '—'}</dd></div>
            <div><dt className="font-bold text-stone">کسب‌وکار</dt><dd className="mt-1">{c.businessName ?? '—'}</dd></div>
            <div><dt className="font-bold text-stone">مسئول خرید</dt><dd className="mt-1">{c.contactPerson ?? '—'}</dd></div>
            <div><dt className="font-bold text-stone">نوع فعالیت</dt><dd className="mt-1">{c.activityType ?? '—'}</dd></div>
            <div><dt className="font-bold text-stone">حجم خرید تقریبی</dt><dd className="mt-1">{c.approxMonthlyVolume ?? '—'}</dd></div>
            <div className="sm:col-span-2"><dt className="font-bold text-stone">محصولات موردنیاز</dt><dd className="mt-1">{c.productInterests ?? '—'}</dd></div>
            {c.businessDescription && (
              <div className="sm:col-span-2"><dt className="font-bold text-stone">توضیحات کسب‌وکار</dt><dd className="mt-1 leading-7">{c.businessDescription}</dd></div>
            )}
          </dl>
        </section>

              <section className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">شرایط اعتباری و سهمیه (سطح ۳)</Heading>
        <Text tone="muted" className="mt-2 leading-7">
          سقف اعتبار و سهمیه خرید ماهانه این مشتری؛ خالی گذاشتن هر فیلد یعنی محدودیتی در آن بخش ثبت نشده است.
          بدهی فعلی: <span className="font-extrabold text-charcoal">{formatToman(debt.debtToman)}</span>
          {debt.monthlyQuotaToman != null && <> · مصرف این ماه: {formatToman(debt.monthSpentToman)} از {formatToman(debt.monthlyQuotaToman)}</>}
        </Text>
        <form action={setCreditTermsAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="customerId" value={c.id} />
          <div>
            <label htmlFor="creditLimitToman" className={labelClass}>سقف اعتبار (تومان)</label>
            <input id="creditLimitToman" name="creditLimitToman" type="number" min={0} step={1} defaultValue={c.creditLimitToman ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="monthlyQuotaToman" className={labelClass}>سهمیه خرید ماهانه (تومان)</label>
            <input id="monthlyQuotaToman" name="monthlyQuotaToman" type="number" min={0} step={1} defaultValue={c.monthlyQuotaToman ?? ''} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="creditTermsFa" className={labelClass}>شرایط اختصاصی</label>
            <textarea id="creditTermsFa" name="creditTermsFa" rows={2} defaultValue={c.creditTermsFa ?? ''} className={`${inputClass} h-auto py-3`} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="outline">ثبت شرایط اعتباری</Button>
          </div>
        </form>
      </section>

<section aria-label="یادداشت داخلی" className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">یادداشت داخلی فروش</Heading>
          <form action={addNoteAction} className="mt-4">
            <input type="hidden" name="customerId" value={c.id} />
            <label htmlFor="note" className={labelClass}>یادداشت جدید</label>
            <textarea id="note" name="note" required rows={3} className={`${inputClass} h-auto py-3`} />
            <div className="mt-3"><Button type="submit" size="sm" variant="outline">ثبت یادداشت</Button></div>
          </form>
          {notes.length === 0 ? (
            <Text tone="muted" className="mt-4 text-sm">یادداشتی ثبت نشده است.</Text>
          ) : (
            <ul className="mt-5 space-y-3">
              {notes.map((n) => (
                <li key={n.id} className="rounded-lg bg-ivory p-3 text-sm leading-7">
                  {n.note}
                  <span className="block text-xs text-stone">{formatDateTimeFa(n.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-label="قیمت‌های اختصاصی مشتری" className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">قیمت‌های اختصاصی این مشتری</Heading>
        <Text tone="muted" className="mt-2 text-sm leading-7">
          قیمت اختصاصی (customerPrices) قبل از پلکان‌های مخاطب اعمال می‌شود و فقط روی سرور اثر دارد.
        </Text>
        {customerPrices.length === 0 ? (
          <Text tone="muted" className="mt-3 text-sm">قیمت اختصاصی ثبت نشده است.</Text>
        ) : (
          <ul className="mt-4 divide-y divide-hairline">
            {customerPrices.map(({ price, product }) => (
              <li key={price.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span>
                  <strong className="text-charcoal">{product.nameFa}</strong>{' '}
                  <span className="font-mono text-xs text-stone ltr-id">{product.sku}</span>{' '}
                  <span className="text-stone">/ {SELLING_UNIT_LABELS_FA[price.unit as SellingUnit]}</span>
                </span>
                <span className="flex items-center gap-3">
                  <strong className="text-cypress">{formatToman(price.priceToman)}</strong>
                  <form action={deleteCustomerPriceAction} className="inline">
                    <input type="hidden" name="id" value={price.id} />
                    <input type="hidden" name="customerId" value={c.id} />
                    <Button type="submit" size="sm" variant="ghost" className="text-error">حذف</Button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        )}
        <form action={setCustomerPriceAction} className="mt-5 grid gap-3 border-t border-hairline pt-5 sm:grid-cols-4">
          <input type="hidden" name="customerId" value={c.id} />
          <div className="sm:col-span-2">
            <label htmlFor="cp-product" className={labelClass}>کالا</label>
            <select id="cp-product" name="productId" required className={inputClass}>
              {productOptions.map((prod) => (
                <option key={prod.id} value={prod.id}>{prod.nameFa} — {prod.sku}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cp-unit" className={labelClass}>واحد</label>
            <select id="cp-unit" name="unit" required defaultValue="meter" className={inputClass}>
              {(['meter', 'roll', 'piece', 'sample'] as SellingUnit[]).map((u) => (
                <option key={u} value={u}>{SELLING_UNIT_LABELS_FA[u]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cp-price" className={labelClass}>قیمت واحد (تومان)</label>
            <input id="cp-price" name="priceToman" type="number" min={0} step={1} required className={inputClass} />
          </div>
          <div className="sm:col-span-4">
            <Button type="submit" size="sm" variant="outline">ثبت / به‌روزرسانی قیمت اختصاصی</Button>
          </div>
        </form>
      </section>

      <section aria-label="سفارش‌های مشتری" className="overflow-hidden rounded-xl border border-hairline bg-white">
        <div className="border-b border-hairline bg-ivory px-5 py-3">
          <Heading as="h3">سفارش‌های اخیر مشتری ({formatNumber(orders.length)})</Heading>
        </div>
        {orders.length === 0 ? (
          <p className="px-5 py-4 text-sm text-stone">سفارشی ثبت نشده است.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span>
                  <Link href={`/account/orders/${o.id}`} className="font-mono font-bold text-charcoal hover:text-cypress ltr-id">
                    {o.id.slice(0, 8)}
                  </Link>{' '}
                  <span className="text-stone">{formatDateFa(o.createdAt)}</span>
                </span>
                <span className="flex items-center gap-2">
                  <Badge tone="neutral">{o.status}</Badge>
                  <strong className="text-cypress">{formatToman(o.totalToman)}</strong>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
