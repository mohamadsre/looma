import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db/client';
import { addMediaAction, createLotAction, deleteMediaAction, lotQcAction, moveMediaAction, replaceTiersAction, setMediaHeroAction, setMediaVariantAction, setOfferVerificationAction, updateCatalogSettingsAction, updateProductAction } from '../../actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatDateTimeFa, formatNumber, formatToman } from '@/lib/format';
import { catalogCompleteness, resolveCatalogHero } from '@/modules/catalog/catalog';
import { getAdminProduct } from '@/modules/admin/service';
import { SELLING_UNIT_LABELS_FA, SUPPLY_SOURCE_LABELS_FA, type SellingUnit, type SupplySourceType } from '@/modules/catalog/types';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';
const ALL_UNITS: SellingUnit[] = ['meter', 'roll', 'piece', 'sample'];
const AUDIENCES = [
  { value: 'retail', label: 'خرده' },
  { value: 'professional', label: 'حرفه‌ای' },
  { value: 'wholesale', label: 'عمده' },
] as const;

export default async function AdminProductEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const db = await getDb();
  const detail = await getAdminProduct(db, id);
  if (!detail) notFound();
  const { product: p, tiers, lots, inventoryByLot, categories, offers, media, variants } = detail;
  const catalogHero = resolveCatalogHero(media, variants.find((v) => v.isActive)?.id ?? null);
  const catalogState = catalogCompleteness({ composition: p.composition, widthCm: p.widthCm, hero: catalogHero });
  const variantNameOf = (variantId: string | null) =>
    variantId ? (variants.find((v) => v.id === variantId)?.nameFa ?? 'رنگ') : 'عمومی محصول';
  const units = (p.sellingUnits as SellingUnit[]) ?? [];
  const tierSlots: Array<(typeof tiers)[number] | null> = [...tiers];
  while (tierSlots.length < 10) tierSlots.push(null);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Heading as="h2">{p.nameFa}</Heading>
        <span className="font-mono text-sm text-stone ltr-id">{p.sku}</span>
        {p.isDemo && <Badge tone="demo">نمایشی</Badge>}
        <Link href={`/products/${p.slug}`} className="text-sm font-bold text-cypress underline underline-offset-4">
          مشاهده در فروشگاه
        </Link>
      </div>

      {error === 'min_price' && (
        <p role="alert" className="rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          قیمت واردشده کمتر از حداقل قیمت مجاز فروش این کالا است و ذخیره نشد. ابتدا پلکان‌ها/قیمت اختصاصی را اصلاح کنید.
        </p>
      )}

      {/* Core fields */}
      <form action={updateProductAction} className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">مشخصات کالا</Heading>
        <input type="hidden" name="productId" value={p.id} />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="nameFa" className={labelClass}>نام کالا *</label>
            <input id="nameFa" name="nameFa" required defaultValue={p.nameFa} className={inputClass} />
          </div>
          <div>
            <label htmlFor="categoryId" className={labelClass}>دسته</label>
            <select id="categoryId" name="categoryId" defaultValue={p.categoryId ?? ''} className={inputClass}>
              <option value="">بدون دسته</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.nameFa}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="supplySourceType" className={labelClass}>منشأ تأمین</label>
            <select id="supplySourceType" name="supplySourceType" defaultValue={p.supplySourceType ?? ''} className={inputClass}>
              <option value="">ثبت نشده</option>
              {(Object.entries(SUPPLY_SOURCE_LABELS_FA) as [SupplySourceType, string][]).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="brandName" className={labelClass}>برند / تولیدکننده</label>
            <input id="brandName" name="brandName" defaultValue={p.brandName ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="composition" className={labelClass}>ترکیب الیاف (جنس)</label>
            <input id="composition" name="composition" defaultValue={p.composition ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="widthCm" className={labelClass}>عرض (سانتی‌متر)</label>
            <input id="widthCm" name="widthCm" type="number" min={0} step={1} defaultValue={p.widthCm ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="gsm" className={labelClass}>وزن (GSM)</label>
            <input id="gsm" name="gsm" type="number" min={0} step={1} defaultValue={p.gsm ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="weightGrams" className={labelClass}>وزن هر متر (گرم)</label>
            <input id="weightGrams" name="weightGrams" type="number" min={0} step={1} defaultValue={p.weightGrams ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="weaveType" className={labelClass}>نوع بافت</label>
            <input id="weaveType" name="weaveType" defaultValue={p.weaveType ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="colorFa" className={labelClass}>رنگ</label>
            <input id="colorFa" name="colorFa" defaultValue={p.colorFa ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="pattern" className={labelClass}>طرح</label>
            <input id="pattern" name="pattern" defaultValue={p.pattern ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="applicationFa" className={labelClass}>کاربرد</label>
            <input id="applicationFa" name="applicationFa" defaultValue={p.applicationFa ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="moq" className={labelClass}>حداقل سفارش *</label>
            <input id="moq" name="moq" type="number" min={1} step={1} required defaultValue={p.moq} className={inputClass} />
          </div>
          <div>
            <label htmlFor="orderStep" className={labelClass}>گام افزایش سفارش</label>
            <input id="orderStep" name="orderStep" type="number" min={1} step={1} defaultValue={p.orderStep} className={inputClass} />
            <p className="mt-1 text-xs text-stone">فقط مضرب‌های این عدد قابل سفارش‌اند (مثلاً ۵ یعنی فقط ۵، ۱۰، ۱۵ و…)</p>
          </div>
          <div>
            <label htmlFor="minSalePriceToman" className={labelClass}>حداقل قیمت مجاز فروش (تومان)</label>
            <input id="minSalePriceToman" name="minSalePriceToman" type="number" min={0} step={1} defaultValue={p.minSalePriceToman ?? ''} className={inputClass} />
            <p className="mt-1 text-xs text-stone">پلکان یا قیمت اختصاصی پایین‌تر از این مبلغ مسدود می‌شود. خالی = بدون کف قیمت.</p>
          </div>
          <div>
            <label htmlFor="status" className={labelClass}>وضعیت نمایش</label>
            <select id="status" name="status" defaultValue={p.status} className={inputClass}>
              <option value="active">فعال</option>
              <option value="draft">پیش‌نویس</option>
              <option value="archived">بایگانی</option>
            </select>
          </div>
          <fieldset className="sm:col-span-2">
            <legend className={labelClass}>واحدهای فروش</legend>
            <div className="flex flex-wrap gap-4">
              {ALL_UNITS.map((u) => (
                <label key={u} className="flex items-center gap-2 text-sm font-bold text-charcoal">
                  <input type="checkbox" name={`unit_${u}`} value="1" defaultChecked={units.includes(u)} className="h-5 w-5 rounded border-hairline accent-[#143632]" />
                  {SELLING_UNIT_LABELS_FA[u]}
                </label>
              ))}
              <label className="flex items-center gap-2 text-sm font-bold text-charcoal">
                <input type="checkbox" name="sampleAvailable" value="1" defaultChecked={p.sampleAvailable} className="h-5 w-5 rounded border-hairline accent-[#143632]" />
                نمونه دارد
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-charcoal">
                <input type="checkbox" name="wholesaleEnabled" value="1" defaultChecked={p.wholesaleEnabled} className="h-5 w-5 rounded border-hairline accent-[#143632]" />
                فروش عمده فعال باشد
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-charcoal">
                <input type="checkbox" name="isFeatured" value="1" defaultChecked={p.isFeatured} className="h-5 w-5 rounded border-hairline accent-[#143632]" />
                پرفروش / ویژه
              </label>
            </div>
          </fieldset>
          <div>
            <label htmlFor="sizeFa" className={labelClass}>قواره / ابعاد</label>
            <input id="sizeFa" name="sizeFa" defaultValue={p.sizeFa ?? ''} placeholder="مثلاً قواره ۹۰×۹۰ سانتی‌متر" className={inputClass} />
          </div>
          <div>
            <label htmlFor="seasonFa" className={labelClass}>فصل استفاده</label>
            <input id="seasonFa" name="seasonFa" defaultValue={p.seasonFa ?? ''} placeholder="مثلاً تابستان" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="descriptionFa" className={labelClass}>توضیحات کالا</label>
            <textarea id="descriptionFa" name="descriptionFa" rows={3} defaultValue={p.descriptionFa ?? ''} className={`${inputClass} h-auto py-3`} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="careInstructionsFa" className={labelClass}>شرایط شست‌وشو و نگهداری</label>
            <textarea id="careInstructionsFa" name="careInstructionsFa" rows={2} defaultValue={p.careInstructionsFa ?? ''} className={`${inputClass} h-auto py-3`} />
          </div>
        </div>
        <div className="mt-6"><Button type="submit">ذخیره مشخصات</Button></div>
      </form>

      {/* Price tiers */}
      <form action={replaceTiersAction} className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">پلکان‌های قیمت</Heading>
        <Text tone="muted" className="mt-2 text-sm leading-7">
          هر ردیف یک پلکان است (مخاطب × واحد × حداقل تعداد ← قیمت واحد به تومان). ردیف خالی حذف می‌شود؛ ذخیره این فرم کل پلکان‌های فعلی کالا را با ردیف‌های زیر جایگزین می‌کند.
        </Text>
        <input type="hidden" name="productId" value={p.id} />
        <div className="mt-5 space-y-3">
          {tierSlots.map((t, i) => (
            <div key={i} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div>
                <label htmlFor={`tier_audience_${i}`} className={labelClass}>مخاطب</label>
                <select id={`tier_audience_${i}`} name={`tier_audience_${i}`} defaultValue={t?.audience ?? 'retail'} className={inputClass}>
                  {AUDIENCES.map((a) => (
                    <option key={a.value} value={a.value}>{a.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`tier_unit_${i}`} className={labelClass}>واحد</label>
                <select id={`tier_unit_${i}`} name={`tier_unit_${i}`} defaultValue={t?.unit ?? 'meter'} className={inputClass}>
                  {ALL_UNITS.map((u) => (
                    <option key={u} value={u}>{SELLING_UNIT_LABELS_FA[u]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`tier_minQty_${i}`} className={labelClass}>حداقل تعداد</label>
                <input id={`tier_minQty_${i}`} name={`tier_minQty_${i}`} type="number" min={1} step={1} defaultValue={t?.minQty ?? ''} className={inputClass} />
              </div>
              <div>
                <label htmlFor={`tier_price_${i}`} className={labelClass}>قیمت واحد (تومان)</label>
                <input id={`tier_price_${i}`} name={`tier_price_${i}`} type="number" min={0} step={1} defaultValue={t?.priceToman ?? ''} className={inputClass} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6"><Button type="submit">ذخیره پلکان‌ها</Button></div>
      </form>

      {/* Lots & QC */}
      <section aria-label="لات‌ها و کنترل کیفیت" className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">لات‌ها و کنترل کیفیت</Heading>
        {lots.length === 0 ? (
          <Text tone="muted" className="mt-3 text-sm">لاتی برای این کالا ثبت نشده است.</Text>
        ) : (
          <ul className="mt-4 divide-y divide-hairline">
            {lots.map((lot) => {
              const inv = inventoryByLot.get(lot.id);
              return (
                <li key={lot.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    <span className="font-mono font-bold text-charcoal ltr-id">{lot.lotNo}</span>
                    <span className="ms-2 text-stone">دریافتی: {formatNumber(lot.receivedQty)}</span>
                    {lot.locationFa && <span className="ms-2 text-stone">محل نگهداری: {lot.locationFa}</span>}
                    {inv && <span className="ms-2 text-stone">موجود انبار: {formatNumber(inv.onHandQty)} · رزرو: {formatNumber(inv.reservedQty)}</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge tone={lot.qcStatus === 'passed' ? 'success' : lot.qcStatus === 'failed' ? 'neutral' : 'demo'}>
                      {lot.qcStatus === 'passed' ? 'QC قبول' : lot.qcStatus === 'failed' ? 'QC مردود' : 'در انتظار QC'}
                    </Badge>
                    {lot.qcStatus === 'pending' && (
                      <>
                        <form action={lotQcAction} className="inline">
                          <input type="hidden" name="lotId" value={lot.id} />
                          <input type="hidden" name="decision" value="passed" />
                          <Button type="submit" size="sm">قبول QC</Button>
                        </form>
                        <form action={lotQcAction} className="inline">
                          <input type="hidden" name="lotId" value={lot.id} />
                          <input type="hidden" name="decision" value="failed" />
                          <Button type="submit" size="sm" variant="ghost" className="text-error">رد</Button>
                        </form>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <form action={createLotAction} className="mt-6 border-t border-hairline pt-5">
          <Heading as="h3">ثبت لات جدید</Heading>
          <input type="hidden" name="productId" value={p.id} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="lotNo" className={labelClass}>شماره لات *</label>
              <input id="lotNo" name="lotNo" required placeholder="L-1405-01" className={inputClass} />
            </div>
            <div>
              <label htmlFor="receivedQty" className={labelClass}>مقدار دریافتی *</label>
              <input id="receivedQty" name="receivedQty" type="number" min={1} step={1} required className={inputClass} />
            </div>
            <div>
              <label htmlFor="purchaseUnitCostToman" className={labelClass}>قیمت خرید واحد (تومان)</label>
              <input id="purchaseUnitCostToman" name="purchaseUnitCostToman" type="number" min={0} step={1} className={inputClass} />
            </div>
            <div>
              <label htmlFor="locationFa" className={labelClass}>محل نگهداری</label>
              <input id="locationFa" name="locationFa" className={inputClass} placeholder="انبار مرکزی، فروشگاه…" />
            </div>
            <div>
              <label htmlFor="qcStatus" className={labelClass}>وضعیت QC</label>
              <select id="qcStatus" name="qcStatus" defaultValue="pending" className={inputClass}>
                <option value="pending">در انتظار بررسی</option>
                <option value="passed">قبول (ورود به انبار)</option>
                <option value="failed">مردود</option>
              </select>
            </div>
          </div>
          <div className="mt-4"><Button type="submit" variant="outline">ثبت لات</Button></div>
        </form>
      </section>

      <section className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">پیشنهادهای تأمین‌کنندگان</Heading>
        <Text tone="muted" className="mt-2 text-sm leading-7">
          فقط پیشنهادهای تأییدشده و تازه (کمتر از ۷ روز) در موجودی قابل‌تأمین فروشگاه شمرده می‌شوند.
          مدیریت کامل در بخش <Link href="/admin/suppliers" className="font-bold text-cypress underline underline-offset-4">تأمین‌کنندگان</Link> است.
        </Text>
        {offers.length === 0 ? (
          <Text tone="muted" className="mt-4">برای این کالا پیشنهاد تأمین‌کننده‌ای ثبت نشده است.</Text>
        ) : (
          <ul className="mt-4 divide-y divide-hairline text-sm">
            {offers.map(({ offer, supplier }) => (
              <li key={offer.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <Link href={`/admin/suppliers/${supplier.id}`} className="font-extrabold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                    {supplier.name}
                  </Link>
                  <span className="ms-3 text-stone">
                    خرید: {offer.purchasePriceToman != null ? formatToman(offer.purchasePriceToman) : '—'} ·
                    موجودی اعلامی: {offer.reportedAvailableQty != null ? formatNumber(offer.reportedAvailableQty) : '—'} ·
                    حداقل خرید تأمین‌کننده: {formatNumber(offer.minPurchaseQty)}
                    {offer.leadTimeDays != null && ` · زمان تأمین: ${formatNumber(offer.leadTimeDays)} روز`}
                  </span>
                  <span className="ms-3">
                    <Badge tone={offer.verificationStatus === 'verified' ? 'success' : offer.verificationStatus === 'rejected' ? 'error' : 'demo'}>
                      {offer.verificationStatus === 'verified' ? 'تأیید شده' : offer.verificationStatus === 'rejected' ? 'رد شده' : 'در انتظار تأیید'}
                    </Badge>
                  </span>
                  {offer.lastVerifiedAt && <span className="ms-2 text-xs text-stone">تأیید: {formatDateFa(offer.lastVerifiedAt)}</span>}
                </div>
                <span className="flex items-center gap-2">
                  <form action={setOfferVerificationAction} className="inline">
                    <input type="hidden" name="offerId" value={offer.id} />
                    <input type="hidden" name="productId" value={p.id} />
                    <input type="hidden" name="decision" value="verified" />
                    <Button type="submit" size="sm" variant="outline" disabled={offer.verificationStatus === 'verified'}>تأیید موجودی</Button>
                  </form>
                  <form action={setOfferVerificationAction} className="inline">
                    <input type="hidden" name="offerId" value={offer.id} />
                    <input type="hidden" name="productId" value={p.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <Button type="submit" size="sm" variant="ghost" className="text-error" disabled={offer.verificationStatus === 'rejected'}>رد</Button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="تصاویر و ویدئوی محصول" className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">تصاویر و ویدئوی محصول</Heading>
        <Text tone="muted" className="mt-2 text-sm leading-7">
          تصویر اصلی، پیش‌نمایش بافت و ویدئوی حرکت و ریزش پارچه در صفحه محصول نمایش داده می‌شوند. لینک مستقیم فایل (مثلاً mp4) وارد کنید.
        </Text>
        {media.length === 0 ? (
          <Text tone="muted" className="mt-4">هنوز رسانه‌ای برای این کالا ثبت نشده است.</Text>
        ) : (
          <ul className="mt-4 divide-y divide-hairline text-sm">
            {media.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <Badge tone={m.kind === 'video' ? 'success' : 'neutral'}>
                    {m.kind === 'video' ? 'ویدیو' : m.kind === 'macro' ? 'پیش‌نمایش بافت' : 'تصویر'}
                  </Badge>
                  <Badge tone="neutral">{variantNameOf(m.variantId)}</Badge>
                  {m.isCatalogHero && <Badge tone="success">تصویر اصلی کاتالوگ</Badge>}
                  <span dir="ltr" className="max-w-md truncate font-mono text-xs text-stone">{m.url}</span>
                  {m.altFa && <span className="text-stone">{m.altFa}</span>}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <form action={setMediaHeroAction} className="inline">
                    <input type="hidden" name="mediaId" value={m.id} />
                    <input type="hidden" name="on" value={m.isCatalogHero ? 'false' : 'true'} />
                    <Button type="submit" size="sm" variant={m.isCatalogHero ? 'outline' : 'ghost'} disabled={m.kind !== 'image'}>
                      {m.isCatalogHero ? 'لغو تصویر اصلی' : 'تصویر اصلی کاتالوگ'}
                    </Button>
                  </form>
                  <form action={moveMediaAction} className="inline">
                    <input type="hidden" name="mediaId" value={m.id} />
                    <input type="hidden" name="direction" value="up" />
                    <Button type="submit" size="sm" variant="ghost" aria-label="انتقال به بالا">↑</Button>
                  </form>
                  <form action={moveMediaAction} className="inline">
                    <input type="hidden" name="mediaId" value={m.id} />
                    <input type="hidden" name="direction" value="down" />
                    <Button type="submit" size="sm" variant="ghost" aria-label="انتقال به پایین">↓</Button>
                  </form>
                  <form action={setMediaVariantAction} className="flex items-center gap-1.5">
                    <input type="hidden" name="mediaId" value={m.id} />
                    <select name="variantId" defaultValue={m.variantId ?? ''} aria-label="رنگ رسانه" className="h-9 rounded-lg border border-hairline bg-white px-2 text-xs text-charcoal">
                      <option value="">عمومی محصول</option>
                      {variants.map((v) => (
                        <option key={v.id} value={v.id}>{v.nameFa}</option>
                      ))}
                    </select>
                    <Button type="submit" size="sm" variant="outline">انتقال</Button>
                  </form>
                  <form action={deleteMediaAction} className="inline">
                    <input type="hidden" name="mediaId" value={m.id} />
                    <Button type="submit" size="sm" variant="ghost" className="text-error">حذف</Button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        )}
        <form action={addMediaAction} className="mt-6 grid gap-4 border-t border-hairline pt-5 sm:grid-cols-3">
          <input type="hidden" name="productId" value={p.id} />
          <div>
            <label htmlFor="media-kind" className={labelClass}>نوع رسانه</label>
            <select id="media-kind" name="kind" className={inputClass} defaultValue="image">
              <option value="image">تصویر</option>
              <option value="macro">پیش‌نمایش بافت (ماکرو)</option>
              <option value="video">ویدیو</option>
            </select>
          </div>
          <div>
            <label htmlFor="media-url" className={labelClass}>لینک فایل</label>
            <input id="media-url" name="url" dir="ltr" required inputMode="url" placeholder="https://…" className={inputClass} />
          </div>
          <div>
            <label htmlFor="media-alt" className={labelClass}>متن جایگزین (اختیاری)</label>
            <input id="media-alt" name="altFa" className={inputClass} />
          </div>
          <div>
            <label htmlFor="media-variant" className={labelClass}>رنگ (اختیاری)</label>
            <select id="media-variant" name="variantId" className={inputClass} defaultValue="">
              <option value="">عمومی محصول</option>
              {variants.map((v) => (
                <option key={v.id} value={v.id}>{v.nameFa}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm font-bold text-charcoal">
              <input type="checkbox" name="isCatalogHero" className="h-5 w-5 accent-[#143632]" />
              تصویر اصلی کاتالوگ باشد
            </label>
          </div>
          <div className="sm:col-span-3">
            <Button type="submit">افزودن رسانه</Button>
          </div>
        </form>
      </section>

      <section aria-label="کاتالوگ محصول" className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">کاتالوگ محصول</Heading>
        <Text tone="muted" className="mt-2 text-sm leading-7">
          کاتالوگ اختصاصی این کالا در پایین صفحه محصول نمایش داده می‌شود و PDF آن برای همان رنگ تولید می‌شود. کاتالوگ
          عمداً قیمت و موجودی ندارد؛ قیمت‌ها از بخش «پلکان‌های قیمت» همین صفحه مدیریت می‌شوند و در صفحه محصول به‌صورت
          زنده (بر اساس سطح حساب مشتری) نمایش داده می‌شوند.
        </Text>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
          {[
            { ok: catalogHero != null, label: 'تصویر اصلی کاتالوگ' },
            { ok: Boolean(p.composition?.trim()), label: 'ترکیب الیاف' },
            { ok: p.widthCm != null, label: 'عرض پارچه' },
          ].map((item) => (
            <li key={item.label} className="flex items-center gap-2">
              <Badge tone={item.ok ? 'success' : 'demo'}>{item.ok ? 'کامل' : 'ناقص'}</Badge>
              <span className="font-bold text-charcoal">{item.label}</span>
            </li>
          ))}
        </ul>
        {!catalogState.complete && (
          <p className="mt-4 rounded-lg bg-warning/10 px-4 py-3 text-sm font-bold leading-6 text-warning">
            کاتالوگ ناقص است و در صفحه محصول نمایش داده نمی‌شود. موارد ناقص: {catalogState.missingFa.join('، ')}
          </p>
        )}
        <form action={updateCatalogSettingsAction} className="mt-5 flex flex-wrap items-end gap-4 border-t border-hairline pt-5">
          <input type="hidden" name="productId" value={p.id} />
          <label className="flex items-center gap-2 pb-2 text-sm font-bold text-charcoal">
            <input type="checkbox" name="enabled" defaultChecked={p.catalogEnabled} className="h-5 w-5 accent-[#143632]" />
            کاتالوگ فعال باشد
          </label>
          <div>
            <label htmlFor="catalog-template" className={labelClass}>قالب کاتالوگ</label>
            <select id="catalog-template" name="template" className={inputClass} defaultValue={p.catalogTemplate}>
              <option value="classic">کلاسیک لوما</option>
            </select>
          </div>
          <Button type="submit" variant="outline">ذخیره تنظیمات کاتالوگ</Button>
        </form>
        <p className="mt-4 text-xs text-stone">
          آخرین بروزرسانی کاتالوگ: {formatDateTimeFa(p.catalogUpdatedAt ?? p.updatedAt)}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button href={`/products/${p.slug}#product-catalog`} variant="outline" size="sm">مشاهده پیش‌نمایش در صفحه محصول</Button>
          <Button href={`/api/catalog/pdf/${p.slug}`} variant="outline" size="sm">دانلود PDF کاتالوگ</Button>
          <Button href={`/api/catalog/pdf/${p.slug}?refresh=1`} variant="ghost" size="sm">بازسازی PDF</Button>
        </div>
        {variants.filter((v) => v.isActive).length > 1 && (
          <p className="mt-3 text-xs leading-6 text-stone">
            PDF هر رنگ:{' '}
            {variants
              .filter((v) => v.isActive)
              .map((v) => (
                <span key={v.id} className="ms-1">
                  <Link href={`/api/catalog/pdf/${p.slug}?variant=${v.id}`} className="font-bold text-cypress underline underline-offset-4">{v.nameFa}</Link>
                </span>
              ))}
          </p>
        )}
      </section>
    </div>
  );
}
