'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { effectiveOrderStep, pickTier, qtySatisfiesStep, type PriceTierLike } from '@/lib/pricing-core';
import { formatNumber, formatToman } from '@/lib/format';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';

type VariantOption = { id: string; nameFa: string; colorCode: string | null; skuSuffix: string };

type PurchasePanelProps = {
  productId: string;
  slug: string;
  units: SellingUnit[];
  tiersByUnit: Partial<Record<SellingUnit, PriceTierLike[]>>;
  moq: number;
  /** Order quantity step (multiples only); defaults to 1. Sample always 1. */
  orderStep?: number;
  /** Server-resolved per-customer prices for this product (own account only). */
  customerPrices?: Partial<Record<SellingUnit, number>>;
  variants: VariantOption[];
  /** Selected variant (controlled by the PDP interactive wrapper so the
      gallery and catalog preview react to the same selection). */
  variantId: string;
  onVariantChange: (id: string) => void;
  /** WhatsApp order deep-link digits (env-configured; null hides the button). */
  whatsappDigits?: string | null;
  productNameFa?: string;
  productSku?: string;
  unavailable: boolean;
  action: (formData: FormData) => void | Promise<void>;
};

/** Unit/quantity selector with live server-tier pricing (retail in Phase C/D). */
export function PurchasePanel({
  productId,
  slug,
  units,
  tiersByUnit,
  moq,
  orderStep = 1,
  customerPrices,
  variants,
  variantId,
  onVariantChange,
  whatsappDigits,
  productNameFa,
  productSku,
  unavailable,
  action,
}: PurchasePanelProps) {
  const defaultUnit = units.includes('meter') ? 'meter' : units[0];
  const [unit, setUnit] = useState<SellingUnit>(defaultUnit);
  const startQtyFor = (u: SellingUnit) => {
    if (u === 'sample') return 1;
    const s = effectiveOrderStep(orderStep, u);
    const m = moq || 1;
    return Math.ceil(m / s) * s;
  };
  const [qty, setQty] = useState<number>(() => startQtyFor(defaultUnit));
  const step = effectiveOrderStep(orderStep, unit);
  const stepValid = qtySatisfiesStep(qty, step);


  const tiers = useMemo(() => tiersByUnit[unit] ?? [], [tiersByUnit, unit]);
  const tier = useMemo(() => pickTier(tiers, qty), [tiers, qty]);
  const overridePrice = customerPrices?.[unit] ?? null;
  const unitPrice = overridePrice ?? tier?.priceToman ?? null;
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `سلام لوما. برای «${productNameFa ?? 'این محصول'}»${productSku ? ` (${productSku})` : ''} به تعداد ${qty} ${SELLING_UNIT_LABELS_FA[unit]} می‌خواهم سفارش بدهم.`,
      )}`
    : null;

  return (
    <form action={action} className="rounded-xl border border-hairline bg-white p-5">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="unit" value={unit} />
      <input type="hidden" name="variantId" value={variantId} />

      {variants.length > 0 && (
        <div className="mb-5">
          <span className="mb-2 block text-sm font-bold text-charcoal">رنگ / مدل</span>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onVariantChange(v.id)}
                aria-pressed={variantId === v.id}
                className={
                  'inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold transition-colors ' +
                  (variantId === v.id
                    ? 'border-gold bg-ivory text-cypress'
                    : 'border-hairline bg-white text-charcoal hover:border-stone')
                }
              >
                {v.colorCode && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 rounded-full border border-hairline"
                    style={{ backgroundColor: v.colorCode }}
                  />
                )}
                {v.nameFa}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-5">
        <span className="mb-2 block text-sm font-bold text-charcoal">واحد فروش</span>
        <div className="flex flex-wrap gap-2">
          {units.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => {
                setUnit(u);
                setQty(startQtyFor(u));
              }}
              aria-pressed={unit === u}
              className={
                'rounded-lg border px-4 py-2.5 text-sm font-bold transition-colors ' +
                (unit === u
                  ? 'border-cypress bg-cypress text-ivory'
                  : 'border-hairline bg-white text-charcoal hover:border-gold')
              }
            >
              {SELLING_UNIT_LABELS_FA[u]}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5 flex items-end gap-4">
        <div>
          <label htmlFor="qty" className="mb-2 block text-sm font-bold text-charcoal">
            تعداد ({SELLING_UNIT_LABELS_FA[unit]})
          </label>
          <input
            id="qty"
            name="qty"
            type="number"
            min={unit === 'sample' ? 1 : moq}
            step={step}
            value={qty}
            onChange={(e) => setQty(Math.max(0, Number(e.target.value) || 0))}
            className="h-12 w-32 rounded-lg border border-hairline bg-white px-3 text-center font-mono text-lg text-charcoal focus:border-gold focus:outline-none"
          />
        </div>
        <p className="pb-1 text-sm text-stone">
          حداقل سفارش: {formatNumber(moq)} {SELLING_UNIT_LABELS_FA[unit]}
          {step > 1 && (
            <span className="block text-xs font-bold text-cypress">
              فقط مضرب‌های {formatNumber(step)} {SELLING_UNIT_LABELS_FA[unit]} قابل سفارش است
            </span>
          )}
          {!stepValid && (
            <span className="block text-xs font-bold text-error">
              تعداد باید مضرب {formatNumber(step)} باشد
            </span>
          )}
        </p>
      </div>

      <div className="mb-5 rounded-lg bg-ivory p-4">
        {unitPrice != null ? (
          <p className="text-sm text-stone">
            {overridePrice != null ? (
              <>
                <span className="font-bold text-gold">قیمت اختصاصی حساب شما</span> برای هر {SELLING_UNIT_LABELS_FA[unit]}:{' '}
                <span className="text-base font-extrabold text-cypress">{formatToman(unitPrice)}</span>
                {tier && overridePrice !== tier.priceToman && (
                  <span className="block text-xs">قیمت عمومی این تعداد: {formatToman(tier.priceToman)}</span>
                )}
              </>
            ) : (
              <>
                قیمت هر {SELLING_UNIT_LABELS_FA[unit]}:{' '}
                <span className="text-base font-extrabold text-cypress">{formatToman(unitPrice)}</span>
              </>
            )}
            <span className="mt-1 block">
              جمع: <span className="font-extrabold text-charcoal">{formatToman(unitPrice * qty)}</span>
            </span>
          </p>
        ) : (
          <p className="text-sm font-bold text-warning">
            برای این تعداد، قیمت ثبت نشده است — حداقل سفارش عمده/پلکانی را بررسی کنید.
          </p>
        )}
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={unavailable || unitPrice == null || !stepValid}>
        {unavailable ? 'ناموجود — امکان سفارش نیست' : 'افزودن به سبد خرید'}
      </Button>
      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex w-full items-center justify-center rounded-lg border border-[#25D366]/70 bg-white px-4 py-3 text-sm font-bold text-[#128C4B] transition-colors hover:bg-[#25D366]/10"
        >
          سفارش از طریق واتساپ
        </a>
      )}
      {unavailable && (
        <p className="mt-3 text-center text-xs text-stone">
          موجودی قطعی ثبت نشده است؛ پس از شارژ موجودی دوباره تلاش کنید.
        </p>
      )}
    </form>
  );
}
