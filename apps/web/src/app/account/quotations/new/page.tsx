import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { createQuotationAction } from '../actions';
import { products } from '@/db/schema';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { getSessionCustomer } from '@/lib/auth';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal placeholder:text-stone/70 focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';

export default async function NewQuotationPage({
  searchParams,
}: {
  searchParams: Promise<{ productId?: string; error?: string }>;
}) {
  const { productId, error } = await searchParams;
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.customer) redirect(`/login?next=${encodeURIComponent(`/account/quotations/new${productId ? `?productId=${productId}` : ''}`)}`);

  const product = productId
    ? (await db.select().from(products).where(eq(products.id, productId)).limit(1))[0]
    : undefined;
  const units = (product?.sellingUnits as SellingUnit[]) ?? ['meter'];

  return (
    <div className="space-y-6">
      <Heading as="h1">استعلام سفارش عمده</Heading>
      <Text tone="muted" className="text-sm leading-7">
        کالا، واحد و تعداد را مشخص کنید؛ فروش موجودی و قیمت نهایی را بررسی و پیش‌فاکتور صادر می‌کند. هیچ مبلغی تا تأیید شما قطعی ثبت نمی‌شود.
      </Text>
      {error === 'invalid' && (
        <p role="alert" className="rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          کالا یا تعداد انتخابی معتبر نیست.
        </p>
      )}
      {!product && productId && (
        <p role="alert" className="rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          کالای انتخابی یافت نشد؛ از صفحه محصول دوباره استعلام بگیرید.
        </p>
      )}
      <form action={createQuotationAction} className="rounded-xl border border-hairline bg-white p-6">
        <input type="hidden" name="productId" value={product?.id ?? ''} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>کالا</label>
            <p className="flex h-11 items-center rounded-lg bg-ivory px-3 font-bold text-charcoal">
              {product ? product.nameFa : '—'}
            </p>
            {product && <p className="mt-1 font-mono text-xs text-stone ltr-id">{product.sku}</p>}
          </div>
          <div>
            <label htmlFor="unit" className={labelClass}>واحد</label>
            <select id="unit" name="unit" required defaultValue={units[0]} className={inputClass}>
              {units.map((u) => (
                <option key={u} value={u}>{SELLING_UNIT_LABELS_FA[u]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="qty" className={labelClass}>تعداد تقریبی *</label>
            <input id="qty" name="qty" type="number" min={1} step={1} required defaultValue={product?.moq ?? 1} className={inputClass} />
          </div>
          <div>
            <label htmlFor="note" className={labelClass}>توضیحات (رنگ، پروژه، زمان تحویل)</label>
            <input id="note" name="note" className={inputClass} />
          </div>
        </div>
        <div className="mt-6">
          <Button type="submit" disabled={!product}>ثبت درخواست استعلام</Button>
        </div>
      </form>
    </div>
  );
}
