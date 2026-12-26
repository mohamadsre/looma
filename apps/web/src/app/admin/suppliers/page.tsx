import Link from 'next/link';
import { getDb } from '@/db/client';
import { createSupplierAction } from '../actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatNumber } from '@/lib/format';
import { listSuppliers } from '@/modules/admin/service';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';

export default async function AdminSuppliersPage() {
  const db = await getDb();
  const rows = await listSuppliers(db);

  return (
    <div className="space-y-8">
      <div>
        <Heading as="h2">تأمین‌کنندگان</Heading>
        <Text tone="muted" className="mt-2 max-w-3xl leading-8">
          موجودی و قیمت خرید هر تأمین‌کننده را از اینجا به‌روز کنید. فقط پیشنهادهایی که شما تأیید کنید
          (و کمتر از ۷ روز از تأییدشان گذشته باشد) در «موجودی قابل‌تأمین» فروشگاه شمرده می‌شوند.
        </Text>
      </div>

      <form action={createSupplierAction} className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">ثبت تأمین‌کننده جدید</Heading>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="name" className={labelClass}>نام تأمین‌کننده *</label>
            <input id="name" name="name" required className={inputClass} />
          </div>
          <div>
            <label htmlFor="contactName" className={labelClass}>نام تماس</label>
            <input id="contactName" name="contactName" className={inputClass} />
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>تلفن</label>
            <input id="phone" name="phone" className={inputClass} />
          </div>
          <div>
            <label htmlFor="email" className={labelClass}>ایمیل</label>
            <input id="email" name="email" className={inputClass} />
          </div>
          <div>
            <label htmlFor="paymentTerms" className={labelClass}>شرایط پرداخت</label>
            <input id="paymentTerms" name="paymentTerms" className={inputClass} placeholder="نقدی / اعتباری…" />
          </div>
          <div>
            <label htmlFor="leadTimeDays" className={labelClass}>زمان تأمین معمول (روز)</label>
            <input id="leadTimeDays" name="leadTimeDays" type="number" min={0} step={1} className={inputClass} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="reliabilityNotes" className={labelClass}>یادداشت اعتبار و سابقه</label>
            <textarea id="reliabilityNotes" name="reliabilityNotes" rows={2} className={`${inputClass} h-auto py-3`} />
          </div>
        </div>
        <div className="mt-5">
          <Button type="submit" variant="outline">ثبت تأمین‌کننده</Button>
        </div>
      </form>

      <section className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">فهرست تأمین‌کنندگان ({formatNumber(rows.length)})</Heading>
        {rows.length === 0 ? (
          <Text tone="muted" className="mt-4">تأمین‌کننده‌ای ثبت نشده است.</Text>
        ) : (
          <ul className="mt-4 divide-y divide-hairline">
            {rows.map(({ supplier, offersCount }) => (
              <li key={supplier.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <Link href={`/admin/suppliers/${supplier.id}`} className="font-extrabold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                    {supplier.name}
                  </Link>
                  {supplier.isDemo && <Badge tone="demo" className="ms-2">نمایشی</Badge>}
                  <span className="ms-3 text-stone">
                    {formatNumber(offersCount)} پیشنهاد کالا
                    {supplier.leadTimeDays != null && ` · زمان تأمین معمول: ${formatNumber(supplier.leadTimeDays)} روز`}
                  </span>
                </div>
                {supplier.phone && <span className="font-mono text-stone ltr-id">{supplier.phone}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
