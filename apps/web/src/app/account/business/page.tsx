import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { saveBusinessProfileAction } from '../actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { getSessionCustomer } from '@/lib/auth';
import {
  B2B_TYPES,
  CUSTOMER_TYPE_LABELS_FA,
  WHOLESALE_STATUS_LABELS_FA,
  type CustomerType,
  type WholesaleStatus,
} from '@/modules/customers/types';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal placeholder:text-stone/70 focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';

export default async function BusinessProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.customer) redirect('/login?next=/account/business');
  const c = session.customer;
  const isB2B = B2B_TYPES.includes(c.type as CustomerType);
  const status = c.wholesaleStatus as WholesaleStatus;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Heading as="h1">پروفایل کسب‌وکار</Heading>
        <Badge tone="neutral">{CUSTOMER_TYPE_LABELS_FA[c.type as CustomerType] ?? c.type}</Badge>
        {isB2B && (
          <Badge tone={status === 'approved' ? 'success' : 'demo'}>
            {WHOLESALE_STATUS_LABELS_FA[status] ?? status}
          </Badge>
        )}
      </div>

      {saved && (
        <p role="status" className="rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-bold text-success">
          اطلاعات ذخیره شد.
          {isB2B && status === 'pending' && ' درخواست شما در انتظار بررسی فروش است؛ پس از تأیید، قیمت عمده فعال می‌شود.'}
        </p>
      )}
      {error === 'invalid' && (
        <p role="alert" className="rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          نام کسب‌وکار را کامل وارد کنید.
        </p>
      )}

      <Text tone="muted" className="text-sm leading-7">
        {c.type === 'professional'
          ? 'با تکمیل این پروفایل، قیمت‌های حرفه‌ای (خیاطان و مزون‌ها) برای حساب شما فعال می‌شود.'
          : isB2B
            ? 'این اطلاعات برای بررسی و فعال‌سازی قیمت عمده استفاده می‌شود. تغییر وضعیت در سوابق حساب ثبت می‌شود.'
            : 'با تکمیل این فرم و درخواست فعال‌سازی عمده، حساب شما پس از بررسی فروش به‌عنوان حساب عمده فعال می‌شود.'}
      </Text>

      <form action={saveBusinessProfileAction} className="rounded-xl border border-hairline bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="businessName" className={labelClass}>نام کسب‌وکار / کارگاه *</label>
            <input id="businessName" name="businessName" required defaultValue={c.businessName ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="contactPerson" className={labelClass}>نام مسئول خرید / تماس</label>
            <input id="contactPerson" name="contactPerson" defaultValue={c.contactPerson ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="activityType" className={labelClass}>نوع فعالیت</label>
            <input id="activityType" name="activityType" placeholder="تولید پوشاک، فروش پارچه، مزون…" defaultValue={c.activityType ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="city" className={labelClass}>شهر</label>
            <input id="city" name="city" defaultValue={c.city ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="nationalId" className={labelClass}>شناسه ملی / کد اقتصادی</label>
            <input id="nationalId" name="nationalId" defaultValue={c.nationalId ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="approxMonthlyVolume" className={labelClass}>حجم خرید تقریبی ماهانه</label>
            <input id="approxMonthlyVolume" name="approxMonthlyVolume" placeholder="مثلاً طاقه‌ای، ماهانه چند نوبت" defaultValue={c.approxMonthlyVolume ?? ''} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="productInterests" className={labelClass}>زمینه محصولات موردنیاز</label>
            <input id="productInterests" name="productInterests" placeholder="روسری ژاکارد، پارچه پرده…" defaultValue={c.productInterests ?? ''} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="businessDescription" className={labelClass}>توضیحات تکمیلی</label>
            <textarea id="businessDescription" name="businessDescription" rows={3} defaultValue={c.businessDescription ?? ''} className={`${inputClass} h-auto py-3`} />
          </div>
          {!isB2B && status !== 'approved' && (
            <label className="flex items-center gap-2 text-sm font-bold text-charcoal sm:col-span-2">
              <input type="checkbox" name="requestWholesale" value="1" defaultChecked={status === 'pending'} className="h-5 w-5 rounded border-hairline accent-[#143632]" />
              درخواست فعال‌سازی حساب عمده (قیمت عمده پس از تأیید فروش)
            </label>
          )}
        </div>
        <div className="mt-6">
          <Button type="submit">ذخیره و ارسال</Button>
        </div>
      </form>
    </div>
  );
}
