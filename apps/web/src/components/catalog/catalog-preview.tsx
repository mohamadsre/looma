'use client';

import { useEffect, useState } from 'react';
import { Heading, Text } from '@/components/ui/typography';
import { DownloadIcon } from '@/components/ui/icons';
import { formatNumber } from '@/lib/format';
import type { CatalogMediaRow } from '@/modules/catalog/catalog-core';

export type CatalogVariantLite = { id: string; nameFa: string; colorCode: string | null; skuSuffix: string };

export type CatalogSpecFields = {
  composition: string | null;
  widthCm: number | null;
  gsm: number | null;
  weightGrams: number | null;
  weaveType: string | null;
  colorFa: string | null;
  colorCode: string | null;
  pattern: string | null;
  texture: string | null;
  applicationFa: string | null;
  originCountry: string | null;
  brandName: string | null;
  careInstructionsFa: string | null;
};

/** Server-computed static catalog data (unchanged by variant selection). */
export type CatalogStaticData = {
  collectionFa: string | null;
  isExclusive: boolean;
  specFields: CatalogSpecFields;
  siteHost: string;
  whatsappDigits: string | null;
  instagram: string | null;
};

type Props = CatalogStaticData & {
  slug: string;
  productNameFa: string;
  sku: string;
  variant: CatalogVariantLite | null;
  variants: CatalogVariantLite[];
  onVariantChange: (id: string) => void;
  hero: CatalogMediaRow | null;
  thumbs: CatalogMediaRow[];
};

/**
 * Online preview of the per-product digital catalog (Phase I). Presentation
 * only: no prices/stock (owner decision — selling lives in the PDP panel
 * above with live values). Selecting a color here drives the same state as
 * the purchase panel, gallery and the downloaded PDF.
 */
export function CatalogPreview(props: Props) {
  const { variant, variants, hero, thumbs, specFields: f } = props;
  const [mainUrl, setMainUrl] = useState<string | null>(hero?.url ?? null);
  useEffect(() => {
    setMainUrl(hero?.url ?? null);
  }, [hero?.url]);

  const colorLine = variant
    ? `${variant.nameFa}${variant.colorCode ? ` — کد رنگ: ${variant.colorCode}` : ''}`
    : [f.colorFa, f.colorCode ? `کد رنگ: ${f.colorCode}` : null].filter(Boolean).join(' — ') || null;

  const rows: [string, string | null][] = [
    ['ترکیب الیاف', f.composition],
    ['عرض پارچه', f.widthCm != null ? `${formatNumber(f.widthCm)} سانتی‌متر` : null],
    ['وزن (GSM)', f.gsm != null ? formatNumber(f.gsm) : null],
    ['وزن هر متر', f.weightGrams != null ? `${formatNumber(f.weightGrams)} گرم` : null],
    ['نوع بافت', f.weaveType],
    ['رنگ', colorLine],
    ['طرح', f.pattern],
    ['بافت / پرداخت', f.texture],
    ['کاربرد', f.applicationFa],
    ['کشور مبدأ (تأییدشده)', f.originCountry],
    ['برند / تولیدکننده', f.brandName],
  ];

  const pdfBase = `/api/catalog/pdf/${props.slug}${variant ? `?variant=${variant.id}` : ''}`;
  const pdfInline = `${pdfBase}${variant ? '&' : '?'}inline=1`;

  return (
    <section id="product-catalog" aria-label="کاتالوگ اختصاصی محصول" className="mt-14 scroll-mt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p dir="ltr" className="text-left text-xs font-bold tracking-[0.2em] text-gold">
            LOOMA TEXTILES
          </p>
          <Heading as="h2" className="mt-2">
            کاتالوگ اختصاصی محصول
          </Heading>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={pdfBase}
            className="inline-flex items-center gap-2 rounded-lg bg-cypress px-5 py-3 text-sm font-bold text-ivory transition-colors hover:bg-cypress/90"
          >
            <DownloadIcon className="h-4 w-4" />
            دانلود کاتالوگ PDF
          </a>
          <a
            href={pdfInline}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-cypress/40 bg-white px-5 py-3 text-sm font-bold text-cypress transition-colors hover:border-gold hover:bg-ivory"
          >
            مشاهده نسخه کامل
          </a>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-hairline bg-white">
        <div className="grid lg:grid-cols-2">
          <div className="bg-ivory p-4 sm:p-6">
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-hairline bg-white">
              {mainUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mainUrl} alt={hero?.altFa ?? props.productNameFa} className="h-full w-full object-contain" loading="lazy" />
              ) : (
                <span className="px-6 text-center text-sm text-stone">تصویر این رنگ ثبت نشده است</span>
              )}
            </div>
            {thumbs.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2" aria-label="تصاویر محصول">
                {thumbs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMainUrl(t.url)}
                    aria-pressed={mainUrl === t.url}
                    className={
                      'h-16 w-24 overflow-hidden rounded-lg border-2 bg-white transition-colors ' +
                      (mainUrl === t.url ? 'border-gold' : 'border-hairline hover:border-stone')
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={t.url} alt={t.altFa ?? ''} className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8">
            {props.isExclusive && (
              <p className="text-sm font-bold text-gold">تولید اختصاصی LOOMA</p>
            )}
            <Heading as="h3" className="mt-1">
              {props.productNameFa}
            </Heading>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone">
              <span dir="ltr" className="ltr-id font-mono font-bold text-charcoal">
                {props.sku}
              </span>
              {props.collectionFa && <span>کالکشن: {props.collectionFa}</span>}
            </p>

            {variants.length > 0 && (
              <div className="mt-5">
                <span className="mb-2 block text-sm font-bold text-charcoal">رنگ انتخاب‌شده</span>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => props.onVariantChange(v.id)}
                      aria-pressed={variant?.id === v.id}
                      className={
                        'inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold transition-colors ' +
                        (variant?.id === v.id
                          ? 'border-gold bg-ivory text-cypress'
                          : 'border-hairline bg-white text-charcoal hover:border-stone')
                      }
                    >
                      {v.colorCode && (
                        <span aria-hidden="true" className="h-4 w-4 rounded-full border border-hairline" style={{ backgroundColor: v.colorCode }} />
                      )}
                      {v.nameFa}
                    </button>
                  ))}
                </div>
                {variant && (
                  <p className="mt-2 text-sm text-stone">
                    {variant.nameFa}
                    {variant.colorCode ? ` — کد رنگ: ${variant.colorCode}` : ''}
                  </p>
                )}
              </div>
            )}

            <dl className="mt-6 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {rows.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-bold text-stone">{label}</dt>
                  <dd className={value ? 'mt-0.5 font-bold leading-6 text-charcoal' : 'mt-0.5 leading-6 text-stone'}>
                    {value ?? 'ثبت نشده است'}
                  </dd>
                </div>
              ))}
            </dl>

            {f.careInstructionsFa && (
              <div className="mt-5 rounded-lg bg-ivory p-4">
                <p className="text-xs font-bold text-stone">مراقبت و نگهداری</p>
                <Text tone="muted" className="mt-1 text-sm leading-7">
                  {f.careInstructionsFa}
                </Text>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-hairline bg-ivory px-6 py-4 text-sm text-stone">
          <span>
            سایت لوما:{' '}
            <span dir="ltr" className="ltr-id font-bold text-charcoal">
              {props.siteHost}
            </span>
          </span>
          {props.whatsappDigits && (
            <span>
              واتس‌اپ فروش:{' '}
              <span dir="ltr" className="ltr-id font-bold text-charcoal">
                +{props.whatsappDigits}
              </span>
            </span>
          )}
          {props.instagram && (
            <span>
              اینستاگرام لوما:{' '}
              <span dir="ltr" className="ltr-id font-bold text-charcoal">
                {props.instagram}
              </span>
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
