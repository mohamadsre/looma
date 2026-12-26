import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db/client';
import { addToCartAction } from '@/app/cart/actions';
import { AvailabilityBadge, AvailabilityExplanation } from '@/components/catalog/availability-badge';
import { ProductCard } from '@/components/catalog/product-card';
import { ProductInteractive } from '@/components/catalog/product-interactive';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Eyebrow, Heading, Text } from '@/components/ui/typography';
import { formatNumber, formatToman } from '@/lib/format';
import { getProductBySlug } from '@/modules/catalog/service';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';
import { getProductTiers, type Audience } from '@/modules/pricing/service';
import { getSessionCustomer } from '@/lib/auth';
import { audienceForCustomer, isFavorite } from '@/modules/customers/service';
import { toggleFavoriteAction } from '@/app/account/actions';
import { customerPrices, supplierOffers } from '@/db/schema';
import { getSellableForProduct } from '@/modules/inventory/service';
import { and, eq } from 'drizzle-orm';
import { supplySourceLabel } from '@/modules/catalog/types';
import { JsonLd } from '@/components/seo/json-ld';
import { CompareToggle } from '@/components/catalog/compare-toggle';
import { SITE, WHATSAPP_DIGITS, INSTAGRAM_URL } from '@/lib/site';
import { catalogCompleteness, resolveCatalogHero } from '@/modules/catalog/catalog';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
};

const ERROR_MESSAGES: Record<string, string> = {
  below_moq: 'تعداد انتخابی کمتر از حداقل سفارش این کالا است.',
  invalid_step: 'تعداد انتخابی باید مضرب گام سفارش این کالا باشد؛ مقدار را بر اساس مضرب اعلام‌شده انتخاب کنید.',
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

  // Effective audience drives the calculator; all audiences are shown
  // publicly in tier tables (D1: display public, purchase gated).
  const session = await getSessionCustomer(db).catch(() => null);
  const audience: Audience = audienceForCustomer(session?.customer ?? undefined);
  const customerId = session?.customer?.id ?? null;
  const favorite = customerId ? await isFavorite(db, customerId, p.id) : false;
  const sellable = await getSellableForProduct(db, p.id);
  const customerPriceOverrides: Partial<Record<SellingUnit, number>> = {};
  if (customerId) {
    const overrideRows = await db
      .select()
      .from(customerPrices)
      .where(and(eq(customerPrices.customerId, customerId), eq(customerPrices.productId, p.id)));
    for (const row of overrideRows) customerPriceOverrides[row.unit as SellingUnit] = row.priceToman;
  }

  // Digital catalog (Phase I): variant-aware preview; gated by product
  // setting + completeness (owner decision: no sales data in the catalog).
  const activeVariantLites = variants
    .filter((v) => v.isActive)
    .map((v) => ({ id: v.id, nameFa: v.nameFa, colorCode: v.colorCode, skuSuffix: v.skuSuffix }));
  const defaultVariant = activeVariantLites[0] ?? null;
  const catalogState = catalogCompleteness({
    composition: p.composition,
    widthCm: p.widthCm,
    hero: resolveCatalogHero(p.media, defaultVariant?.id ?? null),
  });
  const catalogPreviewData =
    p.catalogEnabled && catalogState.complete
      ? {
          collectionFa: p.brandName || p.categoryNameFa,
          isExclusive: p.supplySourceType === 'looma_exclusive',
          specFields: {
            composition: p.composition,
            widthCm: p.widthCm,
            gsm: p.gsm,
            weightGrams: p.weightGrams,
            weaveType: p.weaveType,
            colorFa: p.colorFa,
            colorCode: p.colorCode,
            pattern: p.pattern,
            texture: p.texture,
            applicationFa: p.applicationFa,
            originCountry: p.originCountry,
            brandName: p.brandName,
            careInstructionsFa: p.careInstructionsFa,
          },
          siteHost: SITE.url.replace(/^https?:\/\//, '').replace(/\/+$/, ''),
          whatsappDigits: WHATSAPP_DIGITS,
          instagram: INSTAGRAM_URL,
        }
      : null;

  const toTiers = (rows: { minQty: number; priceToman: number }[]) =>
    rows.map((t) => ({ minQty: t.minQty, priceToman: t.priceToman })).sort((a, b) => a.minQty - b.minQty);
  const tiersByUnit: Partial<Record<SellingUnit, { minQty: number; priceToman: number }[]>> = {};
  const publicTiersByAudience: Partial<Record<Audience, Partial<Record<SellingUnit, { minQty: number; priceToman: number }[]>>>> = {};
  for (const aud of ['retail', 'professional', 'wholesale'] as Audience[]) {
    publicTiersByAudience[aud] = {};
    for (const unit of units) {
      const rows = toTiers(await getProductTiers(db, p.id, aud, unit));
      publicTiersByAudience[aud]![unit] = rows;
      if (aud === audience) tiersByUnit[unit] = rows;
    }
  }
  const [offer] = await db
    .select()
    .from(supplierOffers)
    .where(eq(supplierOffers.productId, p.id))
    .limit(1);
  const supplyLabel = supplySourceLabel(p.supplySourceType);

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
    ['قواره / ابعاد', p.sizeFa],
    ['فصل استفاده', p.seasonFa],
    ['کشور مبدأ (تأییدشده)', p.originCountry],
    ['برند / تولیدکننده', p.brandName],
    ['منشأ تأمین', supplyLabel],
    ['حداقل سفارش', `${formatNumber(p.moq)} ${units[0] ? SELLING_UNIT_LABELS_FA[units[0]] : ''}`],
    ['نمونه', p.sampleAvailable ? 'قابل سفارش' : 'ثبت نشده است'],
  ];

  const base = SITE.url.replace(/\/$/, '');
  const availabilitySchema =
    p.availability.status === 'available' || p.availability.status === 'limited'
      ? 'https://schema.org/InStock'
      : p.availability.status === 'supplier_confirmation' || p.availability.status === 'made_to_order'
        ? 'https://schema.org/PreOrder'
        : 'https://schema.org/OutOfStock';
  const breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: 'فروشگاه', item: `${base}/shop` },
    ...(p.categorySlug && p.categoryNameFa
      ? [{ '@type': 'ListItem', position: 2, name: p.categoryNameFa, item: `${base}/shop/${p.categorySlug}` }]
      : []),
    { '@type': 'ListItem', position: p.categorySlug ? 3 : 2, name: p.nameFa, item: `${base}/products/${p.slug}` },
  ];
  const mainUnit: SellingUnit = units.includes('meter') ? 'meter' : units.includes('piece') ? 'piece' : units[0];
  const mainUnitPrice = (publicTiersByAudience.retail?.[mainUnit] ?? [])[0]?.priceToman ?? null;
  const productJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nameFa,
    sku: p.sku,
    description: `${p.nameFa} — کد کالا ${p.sku}`,
    ...(p.brandName ? { brand: { '@type': 'Brand', name: p.brandName } } : {}),
    ...(mainUnitPrice != null
      ? {
          offers: {
            '@type': 'Offer',
            url: `${base}/products/${p.slug}`,
            priceCurrency: 'IRR',
            price: mainUnitPrice * 10,
            availability: availabilitySchema,
            itemCondition: 'https://schema.org/NewCondition',
          },
        }
      : { availability: availabilitySchema }),
  };

  return (
    <Container className="py-10 lg:py-14">
      <JsonLd data={productJsonLd} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumbItems }} />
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

      <ProductInteractive
        slug={p.slug}
        media={p.media}
        variants={activeVariantLites}
        initialVariantId={defaultVariant?.id ?? null}
        panel={{
          productId: p.id,
          slug: p.slug,
          units,
          tiersByUnit,
          customerPrices: customerPriceOverrides,
          moq: p.moq,
          orderStep: p.orderStep,
          unavailable: p.availability.status === 'unavailable',
          whatsappDigits: WHATSAPP_DIGITS,
          productNameFa: p.nameFa,
          productSku: p.sku,
          action: addToCartAction,
        }}
        catalog={catalogPreviewData}
        infoSlot={<>
          <div className="flex flex-wrap items-center gap-2">
            {p.supplySourceType === 'looma_exclusive' && <Badge tone="success">تولید اختصاصی LOOMA</Badge>}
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
            <AvailabilityExplanation availability={p.availability} unitLabelFa={SELLING_UNIT_LABELS_FA[mainUnit]} />
          </div>
          {sellable.sellableQty > 0 && (
            <p className="mt-3 rounded-lg bg-ivory px-4 py-3 text-sm leading-7 text-charcoal">
              قابل تأمین:{' '}
              <span className="font-extrabold">
                {formatNumber(sellable.sellableQty)} {SELLING_UNIT_LABELS_FA[mainUnit]}
              </span>
              <span className="text-stone">
                {sellable.physicalQty > 0 && ` · موجود در انبار لوما: ${formatNumber(sellable.physicalQty)}`}
                {sellable.supplierQty > 0 && ` · تأمین‌کننده تأییدشده: ${formatNumber(sellable.supplierQty)}`}
              </span>
            </p>
          )}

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

        </>}
        belowPanelSlot={<>

          <div className="mt-4">
            <CompareToggle product={{ id: p.id, slug: p.slug, nameFa: p.nameFa }} />
          </div>

          {customerId && (
            <form action={toggleFavoriteAction} className="mt-4">
              <input type="hidden" name="productId" value={p.id} />
              <input type="hidden" name="back" value={`/products/${p.slug}`} />
              <Button type="submit" variant="outline" size="sm">
                {favorite ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
              </Button>
            </form>
          )}

          <div className="mt-5 rounded-xl border border-hairline bg-white p-5">
            <Heading as="h3">خرید عمده و استعلام</Heading>
            <Text tone="muted" className="mt-2 text-sm leading-7">
              قیمت‌های عمده و حرفه‌ای برای آگاهی عمومی نمایش داده می‌شوند؛ خرید با این قیمت‌ها پس از تأیید حساب تجاری فعال است.
              خریداران تجاری پیش از ثبت قطعی، موجودی و قیمت نهایی را از فروش تأیید می‌گیرند.
            </Text>
            {offer?.leadTimeDays != null && (
              <p className="mt-2 text-sm text-stone">
                زمان تقریبی تأمین از منبع: {formatNumber(offer.leadTimeDays)} روز (پس از تأیید فروش)
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <Button href={`/account/quotations/new?productId=${p.id}`} variant="outline">
                استعلام سفارش عمده
              </Button>
              <Button href="/wholesale" variant="ghost">
                شرایط همکاری عمده
              </Button>
            </div>
          </div>

          {p.descriptionFa && (
            <div className="mt-6 rounded-xl border border-hairline bg-white p-6">
              <Heading as="h3">توضیحات کالا</Heading>
              <Text className="mt-4 leading-9">{p.descriptionFa}</Text>
            </div>
          )}
          <div className="mt-6 rounded-xl border border-hairline bg-white p-6">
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
        </>}
        middleSlot={
          <>
      {/* Technical specifications (before the buy panel — Phase 7 order) */}
      <section aria-label="مشخصات فنی" className="mt-8">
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
      </section>

      {/* Tier pricing — public for all audiences (D1) */}
      <section aria-label="قیمت پلکانی" className="mt-8">
        <Eyebrow>قیمت‌گذاری</Eyebrow>
        <Heading className="mt-3">جدول قیمت پلکانی</Heading>
        <Text tone="muted" className="mt-2 text-sm leading-7">
          قیمت نهایی بر اساس نوع حساب و تعداد شما روی سرور محاسبه می‌شود؛ در ماشین‌حساب بالا مبلغ لحظه‌ای را می‌بینید.
        </Text>
        {((p.wholesaleEnabled ? ['retail', 'professional', 'wholesale'] : ['retail']) as Audience[]).map((aud) => {
          const audTiers = publicTiersByAudience[aud] ?? {};
          const hasAny = units.some((u) => (audTiers[u] ?? []).length > 0);
          if (!hasAny) return null;
          const audLabel = aud === 'retail' ? 'خرده‌فروشی' : aud === 'professional' ? 'حرفه‌ای (خیاط/مزون)' : 'عمده';
          return (
            <div key={aud} className="mt-8">
              <Heading as="h3">
                {audLabel}
                {aud !== 'retail' && audience !== aud && (
                  <span className="ms-2 text-sm font-bold text-stone">(خرید پس از تأیید حساب)</span>
                )}
              </Heading>
              <div className="mt-4 grid gap-5 md:grid-cols-2">
                {units.map((unit) => (
                  <div key={unit} className="overflow-hidden rounded-xl border border-hairline bg-white">
                    <p className="border-b border-hairline bg-ivory px-5 py-3 font-extrabold text-cypress">
                      واحد: {SELLING_UNIT_LABELS_FA[unit]}
                    </p>
                    {(audTiers[unit] ?? []).length === 0 ? (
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
                          {(audTiers[unit] ?? []).map((t) => (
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
            </div>
          );
        })}
      </section>



          </>
        }
      />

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
