import Link from 'next/link';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatNumber, formatToman } from '@/lib/format';
import {
  getAdminDiscountDetail,
  listAdminDiscounts,
  type AdminDiscountRow,
  type DiscountComputedStatus,
} from '@/modules/admin/service';
import {
  createDiscountAction,
  updateDiscountAction,
  setDiscountActiveAction,
  deleteDiscountAction,
} from '../actions';
import { ConfirmButton } from '../categories/confirm-button';
import { GenerateCodeButton } from './generate-code-button';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';
const checkboxClass =
  'h-5 w-5 rounded border-hairline accent-[#143632] focus:outline-none focus:ring-2 focus:ring-gold';

const ERROR_MESSAGES: Record<string, string> = {
  invalid: 'داده‌های فرم معتبر نیست؛ موارد ستاره‌دار را بررسی کنید.',
  code_taken: 'این کد تخفیف قبلاً ثبت شده است.',
  invalid_code: 'قالب کد تخفیف معتبر نیست.',
  invalid_percent: 'درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.',
  invalid_amount: 'مبلغ تخفیف ثابت باید حداقل ۱ تومان باشد.',
  invalid_dates: 'تاریخ پایان باید بعد از تاریخ شروع باشد.',
  invalid_min_subtotal: 'حداقل مبلغ سفارش نمی‌تواند منفی باشد.',
  invalid_max_uses: 'سقف استفاده باید حداقل ۱ باشد.',
  invalid_audience: 'مخاطب کد تخفیف معتبر نیست.',
  has_redemptions:
    'این کد استفاده شده است و قابل حذف نیست؛ برای توقف استفاده آن را غیرفعال کنید تا تاریخچهٔ سفارش‌ها حفظ شود.',
  not_found: 'کد تخفیف یافت نشد.',
};

const STATUS_META: Record<
  DiscountComputedStatus,
  { label: string; tone: 'success' | 'demo' | 'warning' | 'error' }
> = {
  active: { label: 'فعال', tone: 'success' },
  scheduled: { label: 'زمان‌بندی‌شده', tone: 'demo' },
  expired: { label: 'منقضی', tone: 'demo' },
  disabled: { label: 'غیرفعال', tone: 'demo' },
  exhausted: { label: 'سقف تکمیل', tone: 'warning' },
};

/** Tehran wall-clock value for <input type="datetime-local">. */
function toTehranInputValue(d: Date | null): string {
  if (!d) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}`;
}

function DiscountForm({
  mode,
  initial,
}: {
  mode: 'create' | 'edit';
  initial?: AdminDiscountRow;
}) {
  return (
    <form
      action={mode === 'create' ? createDiscountAction : updateDiscountAction}
      className="mt-4 grid gap-4 rounded-xl border border-hairline bg-white p-6 sm:grid-cols-2"
    >
      {mode === 'edit' && initial && (
        <input type="hidden" name="discountId" value={initial.id} />
      )}
      <div>
        <label htmlFor="discount-code" className={labelClass}>
          کد تخفیف *
        </label>
        <div className="flex items-center gap-3">
          <input
            id="discount-code"
            name="code"
            required
            dir="ltr"
            placeholder="SAVE10"
            defaultValue={initial?.code ?? ''}
            className={inputClass}
          />
          <GenerateCodeButton />
        </div>
        <p className="mt-1 text-xs leading-6 text-stone">
          حروف بزرگ و کوچک یکسان در نظر گرفته می‌شوند؛ تغییر کد روی سفارش‌های قبلی اثری ندارد.
        </p>
      </div>
      <div>
        <label htmlFor="kind" className={labelClass}>نوع تخفیف *</label>
        <select id="kind" name="kind" defaultValue={initial?.kind ?? 'percent'} className={inputClass}>
          <option value="percent">درصدی</option>
          <option value="fixed">مبلغ ثابت (تومان)</option>
        </select>
      </div>
      <div>
        <label htmlFor="percent" className={labelClass}>درصد تخفیف (۱ تا ۱۰۰)</label>
        <input
          id="percent"
          name="percent"
          type="number"
          min={1}
          max={100}
          dir="ltr"
          defaultValue={initial?.kind === 'percent' ? initial.percent : ''}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="amountToman" className={labelClass}>مبلغ ثابت تخفیف (تومان)</label>
        <input
          id="amountToman"
          name="amountToman"
          type="number"
          min={1}
          dir="ltr"
          defaultValue={initial?.amountToman ?? ''}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="audience" className={labelClass}>مخاطب کد</label>
        <select id="audience" name="audience" defaultValue={initial?.audience ?? ''} className={inputClass}>
          <option value="">همهٔ حساب‌ها</option>
          <option value="retail">فقط خرده‌فروشی</option>
          <option value="wholesale">فقط عمده</option>
        </select>
      </div>
      <div>
        <label htmlFor="minSubtotalToman" className={labelClass}>حداقل مبلغ سفارش (تومان)</label>
        <input
          id="minSubtotalToman"
          name="minSubtotalToman"
          type="number"
          min={0}
          dir="ltr"
          defaultValue={initial?.minSubtotalToman ?? ''}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="activeFrom" className={labelClass}>شروع اعتبار</label>
        <input
          id="activeFrom"
          name="activeFrom"
          type="datetime-local"
          dir="ltr"
          defaultValue={toTehranInputValue(initial?.activeFrom ?? null)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="activeUntil" className={labelClass}>پایان اعتبار</label>
        <input
          id="activeUntil"
          name="activeUntil"
          type="datetime-local"
          dir="ltr"
          defaultValue={toTehranInputValue(initial?.activeUntil ?? null)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="maxUses" className={labelClass}>سقف استفادهٔ کلی</label>
        <input
          id="maxUses"
          name="maxUses"
          type="number"
          min={1}
          dir="ltr"
          defaultValue={initial?.maxUses ?? ''}
          placeholder="بدون سقف"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="maxUsesPerCustomer" className={labelClass}>سقف استفاده برای هر مشتری</label>
        <input
          id="maxUsesPerCustomer"
          name="maxUsesPerCustomer"
          type="number"
          min={1}
          dir="ltr"
          defaultValue={initial?.maxUsesPerCustomer ?? ''}
          placeholder="بدون سقف"
          className={inputClass}
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="noteFa" className={labelClass}>یادداشت داخلی مدیر</label>
        <textarea
          id="noteFa"
          name="noteFa"
          rows={2}
          maxLength={500}
          defaultValue={initial?.noteFa ?? ''}
          className={inputClass}
        />
        <p className="mt-1 text-xs leading-6 text-stone">این یادداشت فقط در پنل مدیریت دیده می‌شود.</p>
      </div>
      <label className="flex items-center gap-2 text-sm font-bold text-charcoal sm:col-span-2">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={initial?.isActive ?? true}
          className={checkboxClass}
        />
        فعال
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" size="lg">
          {mode === 'create' ? 'ایجاد کد تخفیف' : 'ذخیره تغییرات'}
        </Button>
        <Link href="/admin/discounts" className="text-sm font-bold text-stone underline underline-offset-4">
          انصراف
        </Link>
      </div>
    </form>
  );
}

export default async function AdminDiscountsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    sort?: string;
    page?: string;
    edit?: string;
    view?: string;
    new?: string;
    error?: string;
    saved?: string;
  }>;
}) {
  const params = await searchParams;
  const db = await getDb();
  const page = Number(params.page ?? '1') || 1;
  const { rows, total, pageCount } = await listAdminDiscounts(db, {
    q: params.q,
    status: params.status,
    sort: params.sort,
    page,
  });

  const editing = params.edit
    ? rows.find((r) => r.id === params.edit) ??
      (await getAdminDiscountDetail(db, params.edit).then((d) => d?.discount))
    : undefined;
  const viewing = params.view ? await getAdminDiscountDetail(db, params.view) : null;

  const query = (over: Record<string, string>) => {
    const sp = new URLSearchParams();
    const merged = { q: params.q ?? '', status: params.status ?? '', sort: params.sort ?? '', ...over };
    for (const [k, v] of Object.entries(merged)) if (v) sp.set(k, v);
    const qs = sp.toString();
    return qs ? `/admin/discounts?${qs}` : '/admin/discounts';
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Heading as="h2">مدیریت تخفیف‌ها</Heading>
          <Text tone="muted" className="mt-1 text-sm leading-7">
            کدهای تخفیف روی قیمت سروری اعمال می‌شوند؛ سقف استفاده و حداقل مبلغ در لحظهٔ ثبت سفارش سمت سرور کنترل می‌شوند.
          </Text>
        </div>
        <Button href="/admin/discounts?new=1" size="lg">
          کد تخفیف جدید
        </Button>
      </div>

      {params.error && (
        <p role="alert" className="mt-4 rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          {ERROR_MESSAGES[params.error] ?? 'عملیات تخفیف انجام نشد.'}
        </p>
      )}
      {params.saved && (
        <p role="status" className="mt-4 rounded-lg border border-hairline bg-white px-4 py-3 text-sm font-bold text-cypress">
          تغییرات تخفیف ذخیره شد.
        </p>
      )}

      {(editing || params.new !== undefined) && (
        <section aria-label={editing ? 'ویرایش کد تخفیف' : 'کد تخفیف جدید'} className="mt-6">
          <Heading as="h3">{editing ? `ویرایش: ${editing.code}` : 'ایجاد کد تخفیف'}</Heading>
          <DiscountForm mode={editing ? 'edit' : 'create'} initial={editing} />
        </section>
      )}

      {viewing && (
        <section aria-label="جزئیات و عملکرد کد" className="mt-6 rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">جزئیات کد {viewing.discount.code}</Heading>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
            {[
              ['تعداد استفاده', `${formatNumber(viewing.stats.usedCount)} بار`],
              ['سفارش‌های مرتبط', `${formatNumber(viewing.stats.ordersWithCode)} سفارش`],
              ['سفارش موفق (پرداخت‌شده)', `${formatNumber(viewing.stats.successfulOrders)} سفارش`],
              ['مجموع تخفیف اعطاشده (موفق)', formatToman(viewing.stats.successfulDiscountToman)],
              ['مجموع فروش موفق', formatToman(viewing.stats.successfulSalesToman)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-hairline bg-ivory px-4 py-3">
                <dt className="font-bold text-stone">{k}</dt>
                <dd className="mt-1 text-base font-extrabold text-charcoal">{v}</dd>
              </div>
            ))}
          </dl>
          <Text tone="muted" className="mt-3 text-xs leading-6">
            «موفق» یعنی سفارشی که پرداخت آن ثبت شده و لغو/مسترد نشده است؛ سفارش‌های پرداخت‌نشده فروش قطعی محسوب نمی‌شوند.
            {viewing.discount.noteFa ? ` یادداشت مدیر: ${viewing.discount.noteFa}` : ''}
          </Text>
          <Link href="/admin/discounts" className="mt-2 inline-block text-sm font-bold text-cypress underline underline-offset-4">
            بستن جزئیات
          </Link>
        </section>
      )}

      <form action="/admin/discounts" method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="q" className={labelClass}>جست‌وجو در کد</label>
          <input id="q" name="q" defaultValue={params.q ?? ''} placeholder="بخشی از کد…" className={inputClass} />
        </div>
        <div>
          <label htmlFor="status" className={labelClass}>وضعیت</label>
          <select id="status" name="status" defaultValue={params.status ?? ''} className={inputClass}>
            <option value="">همه</option>
            <option value="active">فعال</option>
            <option value="inactive">غیرفعال</option>
            <option value="expired">منقضی</option>
          </select>
        </div>
        <div>
          <label htmlFor="sort" className={labelClass}>مرتب‌سازی</label>
          <select id="sort" name="sort" defaultValue={params.sort ?? ''} className={inputClass}>
            <option value="">جدیدترین</option>
            <option value="oldest">قدیمی‌ترین</option>
            <option value="code">حروف الفبا (کد)</option>
            <option value="used">بیشترین استفاده</option>
          </select>
        </div>
        <Button type="submit" variant="outline">اعمال فیلتر</Button>
      </form>

      <div className="mt-6 overflow-x-auto rounded-xl border border-hairline bg-white">
        <table className="w-full min-w-[860px] text-start">
          <thead>
            <tr className="text-sm text-stone">
              <th className="py-3 pe-3 font-bold">کد</th>
              <th className="py-3 pe-3 font-bold">نوع و مقدار</th>
              <th className="py-3 pe-3 font-bold">بازه اعتبار</th>
              <th className="py-3 pe-3 font-bold">استفاده / سقف</th>
              <th className="py-3 pe-3 font-bold">وضعیت</th>
              <th className="py-3 pe-3 font-bold">ایجاد</th>
              <th className="py-3 font-bold">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const st = STATUS_META[r.computedStatus];
              return (
                <tr key={r.id} className="border-t border-hairline align-middle">
                  <td className="py-3 pe-3">
                    <span className="font-mono font-bold text-charcoal" dir="ltr">{r.code}</span>
                    {r.noteFa && <div className="mt-0.5 max-w-44 truncate text-xs text-stone">{r.noteFa}</div>}
                  </td>
                  <td className="py-3 pe-3 text-sm text-charcoal">
                    {r.kind === 'fixed'
                      ? `${formatToman(r.amountToman ?? 0)} تومان ثابت`
                      : `${formatNumber(r.percent)}٪`}
                    {r.audience && (
                      <span className="text-stone"> · {r.audience === 'retail' ? 'خرده' : 'عمده'}</span>
                    )}
                  </td>
                  <td className="py-3 pe-3 text-sm text-charcoal">
                    {r.activeFrom ? formatDateFa(r.activeFrom) : '—'}
                    {' ← '}
                    {r.activeUntil ? formatDateFa(r.activeUntil) : '—'}
                    {r.minSubtotalToman != null && (
                      <div className="text-xs text-stone">حداقل سفارش: {formatToman(r.minSubtotalToman)}</div>
                    )}
                  </td>
                  <td className="py-3 pe-3 text-sm text-charcoal">
                    {formatNumber(r.usedCount)}
                    {r.maxUses != null ? ` / ${formatNumber(r.maxUses)}` : ' / بدون سقف'}
                    {r.maxUsesPerCustomer != null && (
                      <div className="text-xs text-stone">هر مشتری: {formatNumber(r.maxUsesPerCustomer)}</div>
                    )}
                  </td>
                  <td className="py-3 pe-3">
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </td>
                  <td className="py-3 pe-3 text-sm text-stone">{formatDateFa(r.createdAt)}</td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/discounts?view=${r.id}`}
                        className="text-sm font-bold text-cypress underline underline-offset-4"
                      >
                        جزئیات
                      </Link>
                      <Link
                        href={`/admin/discounts?edit=${r.id}`}
                        className="text-sm font-bold text-cypress underline underline-offset-4"
                      >
                        ویرایش
                      </Link>
                      <form action={setDiscountActiveAction}>
                        <input type="hidden" name="discountId" value={r.id} />
                        <input type="hidden" name="isActive" value={r.isActive ? '0' : '1'} />
                        {r.isActive ? (
                          <ConfirmButton
                            message={`کد «${r.code}» غیرفعال شود؟ مشتریان دیگر نمی‌توانند از آن استفاده کنند.`}
                            className="text-sm font-bold text-charcoal underline underline-offset-4"
                          >
                            غیرفعال‌کردن
                          </ConfirmButton>
                        ) : (
                          <button type="submit" className="text-sm font-bold text-charcoal underline underline-offset-4">
                            فعال‌کردن
                          </button>
                        )}
                      </form>
                      <form action={deleteDiscountAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <ConfirmButton
                          message={`کد «${r.code}» حذف شود؟ اگر قبلاً استفاده شده باشد حذف انجام نمی‌شود.`}
                          className="text-sm font-bold text-error underline underline-offset-4"
                        >
                          حذف
                        </ConfirmButton>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-sm text-stone">
                  کد تخفیفی یافت نشد.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <nav aria-label="صفحه‌بندی" className="mt-4 flex items-center gap-3 text-sm">
        {page > 1 && (
          <Link href={query({ page: String(page - 1) })} className="font-bold text-cypress underline underline-offset-4">
            صفحهٔ قبل
          </Link>
        )}
        <span className="text-stone">
          صفحهٔ {formatNumber(page)} از {formatNumber(pageCount)} · مجموع {formatNumber(total)} کد
        </span>
        {page < pageCount && (
          <Link href={query({ page: String(page + 1) })} className="font-bold text-cypress underline underline-offset-4">
            صفحهٔ بعد
          </Link>
        )}
      </nav>
    </div>
  );
}
