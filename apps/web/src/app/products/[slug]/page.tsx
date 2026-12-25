import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db/client';
import { addToCartAction } from '@/app/cart/actions';
import { AvailabilityBadge, AvailabilityExplanation } from '@/components/catalog/availability-badge';
import { ProductCard } from '@/components/catalog/product-card';
import { ProductGallery } from '@/components/catalog/product-gallery';
import { PurchasePanel } from '@/components/catalog/purchase-panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Eyebrow, Heading, Text } from '@/components/ui/typography';
import { formatNumber, formatToman } from '@/lib/format';
import { getProductBySlug } from '@/modules/catalog/service';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';
import { getProductTiers } from '@/modules/pricing/service';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
};

const ERROR_MESSAGES: Record<string, string> = {
  below_moq: 'تعداد انتخابی کمتر از حداقل سفارش این کالا است.',
  invalid_unit: 'واحد فروش انتخابی برای این کالا معتبر نیست.',
  unavailable: 'این کالا در دسترس نیست.',
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const db = await getDb();
  const data = await getProductBySlug(db, slug);
  if (!data) return { title: 'کالا یافت نشد' };
  const p = data.product;
  return {
    title: `${p.nameFa} | لوما`,
    description: `${p.nameFa} — کد کالا ${p.sku}. مشخصات فنی، قیمت پلکانی و وضعیت موجودی در لوما.`,
    alternates: { canonical: `/products/${p.slug}` },
  };
}

function SpecRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-hairline py-3 last:border-b-0">
      <dt className="shrink-0 font-bold text-charcoal">{label}</dt>
      <dd className={value ? 'text-left leading-7 text-charcoal' : 'text-left leading-7 text-stone'}>
        {value ?? 'ثبت نشده است'}
      </dd>
    </div>
  );
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { error } = await searchParams;
  const db = await getDb();
  const data = await getProductBySlug(db, slug);
  if (!data) notFound();

  const { product: p, variants, passedLots, related } = data;
  const units = (p.sellingUnits as SellingUnit[]) ?? ['meter'];
  const tiersByUnit: Partial<Record<SellingUnit, { minQty: number; priceToman: number }[]>> = {};
  for (const unit of units) {
    const tiers = await getProductTiers(db, p.id, 'retail', unit);
    tiersByUnit[unit] = tiers
      .map((t) => ({ minQty: t.minQty, priceToman: t.priceToman }))
      .sort((a, b) => a.minQty - b.minQty);
  }

  const specs: [string, string | null][] = [
    ['ترکیب الیاف', p.composition],
    ['عرض پارچه', p.widthCm != null ? `${formatNumber(p.widthCm)} سانتی‌متر` : null],
    ['وزن (GSM)', p.gsm != null ? formatNumber(p.gsm) : null],
    ['وزن هر متر', p.weightGrams != null ? `${formatNumber(p.weightGrams)} گرم` : null],
    ['نوع بافت', p.weaveType],
    ['رنگ', p.colorFa],
    ['طرح', p.pattern],
    ['بافت / پرداخت', p.texture],
    ['کاربرد', p.applicationFa],
    ['کشور مبدأ (تأییدشده)', p.originCountry],
    ['حداقل سفارش', `${formatNumber(p.moq)} ${units[0] ? SELLING_UNIT_LABELS_FA[units[0]] : ''}`],
    ['نمونه', p.sampleAvailable ? 'قابل سفارش' : 'ثبت نشده است'],
  ];

  return (
    <Container className="py-10 lg:py-14">
      <nav aria-label="مسیر صفحه" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-stone">
        <Link href="/shop" className="hover:text-cypress">
          فروشگاه
        </Link>
        {p.categorySlug && (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/shop/${p.categorySlug}`} className="hover:text-cypress">
              {p.categoryNameFa}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="font-bold text-charcoal">{p.nameFa}</span>
      </nav>

      {error && ERROR_MESSAGES[error] && (
        <p role="alert" className="mb-6 rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          {ERROR_MESSAGES[error]}
        </p>
      )}

      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery media={p.media.map((m) => ({ id: m.id, kind: m.kind, url: m.url, altFa: m.altFa }))} />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            {p.isDemo && <Badge tone="demo">کالای نمایشی (DEMO)</Badge>}
            <span className="font-mono ltr-id text-sm text-stone">{p.sku}</span>
          </div>
          <Heading as="h1" className="mt-3">
            {p.nameFa}
          </Heading>
          {p.nameEn && (
            <p className="mt-2 font-latin text-lg text-stone" dir="ltr">
              {p.nameEn}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <AvailabilityBadge availability={p.availability} />
          </div>
          <div className="mt-2">
            <AvailabilityExplanation availability={p.availability} />
          </div>

          {passedLots.length > 0 && (
            <p className="mt-4 text-sm leading-7 text-stone">
              لات‌های تأییدشده (QC):{' '}
              {passedLots.map((lot) => (
                <span key={lot.id} className="ms-1 inline-block rounded-md border border-hairline bg-white px-2 py-0.5 font-mono text-xs text-charcoal ltr-id">
                  {lot.lotNo}
                </span>
              ))}
              {p.isDemo && <span className="ms-2">(شماره لات نمایشی)</span>}
            </p>
          )}

          <div className="mt-7">
            <PurchasePanel
              productId={p.id}
              slug={p.slug}
              units={units}
              tiersByUnit={tiersByUnit}
              moq={p.moq}
              variants={variants.map((v) => ({ id: v.id, nameFa: v.nameFa, colorCode: v.colorCode, skuSuffix: v.skuSuffix }))}
              unavailable={p.availability.status === 'unavailable'}
              action={addToCartAction}
            />
          </div>

          <div className="mt-5 rounded-xl border border-hairline bg-white p-5">
            <Heading as="h3">خرید عمده و استعلام</Heading>
            <Text tone="muted" className="mt-2 text-sm">
              خریداران تجاری پیش از ثبت قطعی، موجودی و قیمت نهایی را از فروش تأیید می‌گیرند. قیمت‌های عمده پس از تأیید حساب تجاری نمایش داده می‌شود.
            </Text>
            <div className="mt-4">
              <Button href="/#wholesale" variant="outline">
                اطلاعات خرید عمده
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Tier pricing */}
      <section aria-label="قیمت پلکانی" className="mt-14">
        <Eyebrow>قیمت‌گذاری</Eyebrow>
        <Heading className="mt-3">جدول قیمت پلکانی (خرده‌فروشی)</Heading>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {units.map((unit) => (
            <div key={unit} className="overflow-hidden rounded-xl border border-hairline bg-white">
              <p className="border-b border-hairline bg-ivory px-5 py-3 font-extrabold text-cypress">
                واحد: {SELLING_UNIT_LABELS_FA[unit]}
              </p>
              {(tiersByUnit[unit] ?? []).length === 0 ? (
                <p className="px-5 py-4 text-sm text-stone">برای این واحد قیمتی ثبت نشده است.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-start text-stone">
                      <th scope="col" className="px-5 py-3 font-bold">حداقل تعداد</th>
                      <th scope="col" className="px-5 py-3 font-bold">قیمت هر واحد</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(tiersByUnit[unit] ?? []).map((t) => (
                      <tr key={t.minQty} className="border-t border-hairline">
                        <td className="px-5 py-3">{formatNumber(t.minQty)} {SELLING_UNIT_LABELS_FA[unit]}</td>
                        <td className="px-5 py-3 font-extrabold text-charcoal">{formatToman(t.priceToman)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Technical specifications */}
      <section aria-label="مشخصات فنی" className="mt-14 grid gap-10 lg:grid-cols-2">
        <div className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">مشخصات فنی</Heading>
          <dl className="mt-4">
            {specs.map(([label, value]) => (
              <SpecRow key={label} label={label} value={value} />
            ))}
          </dl>
          {p.colorCode && (
            <p className="mt-4 flex items-center gap-2 text-sm text-stone">
              <span aria-hidden="true" className="inline-block h-5 w-5 rounded-full border border-hairline" style={{ backgroundColor: p.colorCode }} />
              کد رنگ: <span className="font-mono ltr-id">{p.colorCode}</span>
            </p>
          )}
        </div>
        <div className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">مراقبت و شستشو</Heading>
          {p.careInstructionsFa ? (
            <Text className="mt-4 leading-9">{p.careInstructionsFa}</Text>
          ) : (
            <Text tone="muted" className="mt-4">
              دستور مراقبت برای این کالا ثبت نشده است.
            </Text>
          )}
          <Text tone="muted" className="mt-5 text-sm leading-7">
            رنگ و بافت نمایش‌داده‌شده ممکن است با نمونه واقعی تفاوت جزئی داشته باشد؛ پیش از خرید عمده، نمونه پارچه سفارش دهید.
          </Text>
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section aria-label="کالاهای مشابه" className="mt-14">
          <Eyebrow>مشابه</Eyebrow>
          <Heading className="mt-3">کالاهای مرتبط</Heading>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}
