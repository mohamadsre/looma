'use client';

import { useMemo, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading } from '@/components/ui/typography';
import { formatToman } from '@/lib/format';
import type { ShippingMethod } from '@/lib/shipping';

type SavedAddress = {
  id: string;
  labelFa: string;
  isDefault: boolean;
};

type CheckoutFormProps = {
  addresses: SavedAddress[];
  shippingMethods: ShippingMethod[];
  subtotalToman: number;
  hasUnpriced: boolean;
  action: (formData: FormData) => void | Promise<void>;
};

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal placeholder:text-stone/70 focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';

/** Submit button disabled while the server action is in flight (UX layer;
 * the authoritative duplicate protection is the server idempotency key). */
function SubmitOrderButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="mt-6 w-full" disabled={disabled || pending}>
      {pending ? 'در حال ثبت سفارش…' : 'ثبت سفارش'}
    </Button>
  );
}

/** Checkout form — display totals only; the server always recomputes. */
export function CheckoutForm({ addresses, shippingMethods, subtotalToman, hasUnpriced, action }: CheckoutFormProps) {
  const [addressChoice, setAddressChoice] = useState<string>(
    addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? 'new',
  );
  const [shippingId, setShippingId] = useState(shippingMethods[0]?.id ?? '');
  const shipping = useMemo(
    () => shippingMethods.find((m) => m.id === shippingId) ?? shippingMethods[0],
    [shippingId, shippingMethods],
  );
  const total = subtotalToman + (shipping?.priceToman ?? 0);
  // One idempotency key per checkout form session: double-clicks, retries
  // and reconnects reuse it so the server recovers the same order instead
  // of creating a duplicate. A fresh page load mints a new key.
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `k-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <section aria-label="نشانی تحویل" className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">نشانی تحویل</Heading>
        <div className="mt-4 space-y-3">
          {addresses.map((a) => (
            <label key={a.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-hairline p-4 hover:border-gold">
              <input
                type="radio"
                name="addressChoice"
                value={a.id}
                checked={addressChoice === a.id}
                onChange={() => setAddressChoice(a.id)}
                className="mt-1 h-5 w-5 accent-[#143632]"
              />
              <span className="flex-1 leading-7 text-charcoal">{a.labelFa}</span>
              {a.isDefault && <Badge tone="success">پیش‌فرض</Badge>}
            </label>
          ))}
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-hairline p-4 hover:border-gold">
            <input
              type="radio"
              name="addressChoice"
              value="new"
              checked={addressChoice === 'new'}
              onChange={() => setAddressChoice('new')}
              className="mt-1 h-5 w-5 accent-[#143632]"
            />
            <span className="font-bold text-charcoal">آدرس جدید</span>
          </label>
        </div>

        <input type="hidden" name="addressId" value={addressChoice === 'new' ? '' : addressChoice} />
        {addressChoice === 'new' && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="province" className={labelClass}>استان *</label>
              <input id="province" name="province" required className={inputClass} />
            </div>
            <div>
              <label htmlFor="city" className={labelClass}>شهر *</label>
              <input id="city" name="city" required className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="line" className={labelClass}>نشانی کامل *</label>
              <input id="line" name="line" required className={inputClass} />
            </div>
            <div>
              <label htmlFor="postalCode" className={labelClass}>کد پستی</label>
              <input id="postalCode" name="postalCode" inputMode="numeric" className={inputClass} />
            </div>
            <div>
              <label htmlFor="phone" className={labelClass}>تلفن گیرنده</label>
              <input id="phone" name="phone" className={inputClass} />
            </div>
          </div>
        )}
      </section>

      <section aria-label="روش ارسال" className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">روش ارسال</Heading>
        <div className="mt-4 space-y-3">
          {shippingMethods.map((m) => (
            <label key={m.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-hairline p-4 hover:border-gold">
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="shippingMethodId"
                  value={m.id}
                  checked={shippingId === m.id}
                  onChange={() => setShippingId(m.id)}
                  className="h-5 w-5 accent-[#143632]"
                />
                <span className="font-bold text-charcoal">{m.labelFa}</span>
              </span>
              <span className="font-extrabold text-cypress">
                {m.priceToman === 0 ? 'رایگان' : formatToman(m.priceToman)}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs leading-6 text-stone">
          هزینه‌های ارسال تا عقد قرارداد با شرکت‌های حمل، موقت و قابل تغییرند؛ مبلغ نهایی روی سرور محاسبه می‌شود.
        </p>
      </section>

      <section aria-label="پرداخت و یادداشت" className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">پرداخت و یادداشت</Heading>
        <div className="mt-4 rounded-lg border border-gold/60 bg-gold/10 px-4 py-3 text-sm font-bold leading-7 text-charcoal">
          پرداخت آنلاین در انتظار پیکربندی درگاه است و در این مرحله فعال نیست. سفارش ثبت می‌شود و فروش برای هماهنگی پرداخت و ارسال با شما تماس می‌گیرد.
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="discountCode" className={labelClass}>کد تخفیف (اختیاری)</label>
            <input id="discountCode" name="discountCode" className={`${inputClass} font-mono ltr-id text-left`} placeholder="CODE" />
          </div>
          <div>
            <label htmlFor="customerNote" className={labelClass}>یادداشت سفارش</label>
            <input id="customerNote" name="customerNote" className={inputClass} />
          </div>
        </div>
      </section>

      <section aria-label="خلاصه نهایی" className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">خلاصه نهایی</Heading>
        <dl className="mt-4 space-y-2.5 text-[15px]">
          <div className="flex justify-between"><dt className="text-stone">جمع اقلام</dt><dd className="font-bold">{formatToman(subtotalToman)}</dd></div>
          <div className="flex justify-between"><dt className="text-stone">ارسال</dt><dd className="font-bold">{shipping && shipping.priceToman === 0 ? 'رایگان' : shipping ? formatToman(shipping.priceToman) : '—'}</dd></div>
          <div className="flex justify-between border-t border-hairline pt-3 text-base">
            <dt className="font-extrabold">قابل پرداخت (بدون تخفیف)</dt>
            <dd className="font-extrabold text-cypress">{formatToman(total)}</dd>
          </div>
        </dl>
        {hasUnpriced && (
          <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-sm font-bold leading-6 text-warning">
            یک یا چند قلم هنوز قیمت قطعی ندارند؛ ثبت سفارش برای آن‌ها پس از تأیید فروش انجام می‌شود.
          </p>
        )}
        <SubmitOrderButton disabled={hasUnpriced} />
      </section>
    </form>
  );
}
