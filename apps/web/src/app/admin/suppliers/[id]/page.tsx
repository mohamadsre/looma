import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db/client';
import {
  createOfferAction,
  setOfferVerificationAction,
  updateOfferAction,
  updateSupplierAction,
} from '../../actions';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatNumber, formatToman } from '@/lib/format';
import { getSupplierDetail, listAdminProducts } from '@/modules/admin/service';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';

const SOURCE_OPTIONS = [
  { value: 'supplier', label: 'تأمین‌کننده' },
  { value: 'made_to_order', label: 'سفارشی‌ساز' },
  { value: 'custom', label: 'سفارشی' },
  { value: 'consignment', label: 'امانی (موجود نزد ما)' },
] as const;

const VERIFICATION_META: Record<string, { label: string; tone: BadgeTone }> = {
  verified: { label: 'تأیید شده', tone: 'success' },
  rejected: { label: 'رد شده', tone: 'error' },
  pending: { label: 'در انتظار تأیید', tone: 'demo' },
};

function VerificationButtons({ offerId, supplierId, productId, status }: { offerId: string; supplierId: string; productId: string; status: string }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      {(['verified', 'rejected', 'pending'] as const).map((decision) => (
        <form key={decision} action={setOfferVerificationAction} className="inline">
          <input type="hidden" name="offerId" value={offerId} />
          <input type="hidden" name="supplierId" value={supplierId} />
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="decision" value={decision} />
          <Button type="submit" size="sm" variant={status === decision ? 'outline' : 'ghost'} disabled={status === decision}>
            {decision === 'verified' ? 'تأیید موجودی' : decision === 'rejected' ? 'رد' : 'در انتظار'}
          </Button>
        </form>
      ))}
    </span>
  );
}

export default async function AdminSupplierDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = await getDb();
  const detail = await getSupplierDetail(db, id);
  if (!detail) notFound();
  const { supplier, offers } = detail;
  const activeProducts = await listAdminProducts(db, { status: 'active' });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Heading as="h2">{supplier.name}</Heading>
        {supplier.isDemo && <Badge tone="demo">نمایشی</Badge>}
        <Link href="/admin/suppliers" className="text-sm font-bold text-cypress underline underline-offset-4">
          بازگشت به تأمین‌کنندگان
        </Link>
      </div>

      <form action={updateSupplierAction} className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">مشخصات تأمین‌کننده</Heading>
        <input type="hidden" name="supplierId" value={supplier.id} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="name" className={labelClass}>نام *</label>
            <input id="name" name="name" required defaultValue={supplier.name} className={inputClass} />
          </div>
          <div>
            <label htmlFor="contactName" className={labelClass}>نام تماس</label>
            <input id="contactName" name="contactName" defaultValue={supplier.contactName ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>تلفن</label>
            <input id="phone" name="phone" defaultValue={supplier.phone ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="email" className={labelClass}>ایمیل</label>
            <input id="email" name="email" defaultValue={supplier.email ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="paymentTerms" className={labelClass}>شرایط پرداخت</label>
            <input id="paymentTerms" name="paymentTerms" defaultValue={supplier.paymentTerms ?? ''} className={inputClass} />
          </div>
          <div>
            <label htmlFor="leadTimeDays" className={labelClass}>زمان تأمین معمول (روز)</label>
            <input id="leadTimeDays" name="leadTimeDays" type="number" min={0} step={1} defaultValue={supplier.leadTimeDays ?? ''} className={inputClass} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="reliabilityNotes" className={labelClass}>یادداشت اعتبار و سابقه</label>
            <textarea id="reliabilityNotes" name="reliabilityNotes" rows={2} defaultValue={supplier.reliabilityNotes ?? ''} className={`${inputClass} h-auto py-3`} />
          </div>
        </div>
        <div className="mt-5">
          <Button type="submit" variant="outline">ذخیره مشخصات</Button>
        </div>
      </form>

      <section className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">پیشنهادهای این تأمین‌کننده ({formatNumber(offers.length)})</Heading>
        <Text tone="muted" className="mt-2 text-sm leading-7">
          موجودی اعلامی فقط پس از تأیید شما (و تا ۷ روز پس از آن) در موجودی قابل‌تأمین فروشگاه شمرده می‌شود.
        </Text>
        {offers.length === 0 ? (
          <Text tone="muted" className="mt-4">پیشنهادی ثبت نشده است.</Text>
        ) : (
          <ul className="mt-4 divide-y divide-hairline">
            {offers.map(({ offer, product }) => {
              const meta = VERIFICATION_META[offer.verificationStatus] ?? VERIFICATION_META.pending;
              return (
                <li key={offer.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm">
                      <Link href={`/admin/products/${product.id}`} className="font-extrabold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                        {product.nameFa}
                      </Link>
                      <span className="ms-2 font-mono text-xs text-stone ltr-id">{product.sku}</span>
                      <span className="ms-3 text-stone">
                        منبع: {SOURCE_OPTIONS.find((o) => o.value === offer.source)?.label ?? offer.source} ·
                        خرید: {offer.purchasePriceToman != null ? formatToman(offer.purchasePriceToman) : '—'} ·
                        موجودی اعلامی: {offer.reportedAvailableQty != null ? formatNumber(offer.reportedAvailableQty) : '—'} ·
                        حداقل خرید: {formatNumber(offer.minPurchaseQty)}
                        {offer.leadTimeDays != null && ` · زمان تأمین: ${formatNumber(offer.leadTimeDays)} روز`}
                      </span>
                    </div>
                    <span className="flex items-center gap-3">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <VerificationButtons offerId={offer.id} supplierId={supplier.id} productId={product.id} status={offer.verificationStatus} />
                    </span>
                  </div>
                  {offer.lastVerifiedAt && (
                    <p className="mt-1 text-xs text-stone">آخرین تأیید: {formatDateFa(offer.lastVerifiedAt)}</p>
                  )}
                  {offer.notes && <p className="mt-1 text-xs leading-6 text-stone">{offer.notes}</p>}
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-bold text-cypress">ویرایش پیشنهاد</summary>
                    <form action={updateOfferAction} className="mt-3 grid gap-4 rounded-lg bg-ivory p-4 sm:grid-cols-2 lg:grid-cols-3">
                      <input type="hidden" name="offerId" value={offer.id} />
                      <div>
                        <label htmlFor={`src-${offer.id}`} className={labelClass}>منبع</label>
                        <select id={`src-${offer.id}`} name="source" defaultValue={offer.source} className={inputClass}>
                          {SOURCE_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`pp-${offer.id}`} className={labelClass}>قیمت خرید واحد (تومان)</label>
                        <input id={`pp-${offer.id}`} name="purchasePriceToman" type="number" min={0} step={1} defaultValue={offer.purchasePriceToman ?? ''} className={inputClass} />
                      </div>
                      <div>
                        <label htmlFor={`qty-${offer.id}`} className={labelClass}>موجودی اعلامی</label>
                        <input id={`qty-${offer.id}`} name="reportedAvailableQty" type="number" min={0} step={1} defaultValue={offer.reportedAvailableQty ?? ''} className={inputClass} />
                      </div>
                      <div>
                        <label htmlFor={`min-${offer.id}`} className={labelClass}>حداقل خرید تأمین‌کننده *</label>
                        <input id={`min-${offer.id}`} name="minPurchaseQty" type="number" min={1} step={1} required defaultValue={offer.minPurchaseQty} className={inputClass} />
                      </div>
                      <div>
                        <label htmlFor={`lead-${offer.id}`} className={labelClass}>زمان تأمین (روز)</label>
                        <input id={`lead-${offer.id}`} name="leadTimeDays" type="number" min={0} step={1} defaultValue={offer.leadTimeDays ?? ''} className={inputClass} />
                      </div>
                      <div>
                        <label htmlFor={`notes-${offer.id}`} className={labelClass}>یادداشت</label>
                        <input id={`notes-${offer.id}`} name="notes" defaultValue={offer.notes ?? ''} className={inputClass} />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3">
                        <Button type="submit" size="sm" variant="outline">ذخیره پیشنهاد</Button>
                      </div>
                    </form>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <form action={createOfferAction} className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">افزودن پیشنهاد جدید</Heading>
        <input type="hidden" name="supplierId" value={supplier.id} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="productId" className={labelClass}>کالا *</label>
            <select id="productId" name="productId" required className={inputClass} defaultValue="">
              <option value="" disabled>انتخاب کالا…</option>
              {activeProducts.map(({ product }) => (
                <option key={product.id} value={product.id}>
                  {product.sku} — {product.nameFa}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="source" className={labelClass}>منبع</label>
            <select id="source" name="source" defaultValue="supplier" className={inputClass}>
              {SOURCE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="purchasePriceToman" className={labelClass}>قیمت خرید واحد (تومان)</label>
            <input id="purchasePriceToman" name="purchasePriceToman" type="number" min={0} step={1} className={inputClass} />
          </div>
          <div>
            <label htmlFor="reportedAvailableQty" className={labelClass}>موجودی اعلامی</label>
            <input id="reportedAvailableQty" name="reportedAvailableQty" type="number" min={0} step={1} className={inputClass} />
          </div>
          <div>
            <label htmlFor="minPurchaseQty" className={labelClass}>حداقل خرید تأمین‌کننده *</label>
            <input id="minPurchaseQty" name="minPurchaseQty" type="number" min={1} step={1} required defaultValue={1} className={inputClass} />
          </div>
          <div>
            <label htmlFor="leadTimeDays" className={labelClass}>زمان تأمین (روز)</label>
            <input id="leadTimeDays" name="leadTimeDays" type="number" min={0} step={1} className={inputClass} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="notes" className={labelClass}>یادداشت</label>
            <input id="notes" name="notes" className={inputClass} />
          </div>
        </div>
        <Text tone="muted" className="mt-3 text-sm">پیشنهاد جدید در وضعیت «در انتظار تأیید» ثبت می‌شود و تا تأیید شما در موجودی قابل‌تأمین نمی‌آید.</Text>
        <div className="mt-5">
          <Button type="submit" variant="outline">افزودن پیشنهاد</Button>
        </div>
      </form>
    </div>
  );
}
