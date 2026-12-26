import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { toggleFavoriteAction } from '../actions';
import { addToCartAction } from '@/app/cart/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatToman } from '@/lib/format';
import { getSessionCustomer } from '@/lib/auth';
import { audienceForCustomer, listFavorites } from '@/modules/customers/service';
import { resolveUnitPrice } from '@/modules/pricing/service';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';

export const dynamic = 'force-dynamic';

export default async function FavoritesPage() {
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.customer) redirect('/login?next=/account/favorites');
  const customer = session.customer;
  const favorites = await listFavorites(db, customer.id);
  const audience = audienceForCustomer(customer);

  const priced = await Promise.all(
    favorites.map(async (f) => {
      const unit = ((f.product.sellingUnits as SellingUnit[])?.[0] ?? 'meter') as SellingUnit;
      const price = await resolveUnitPrice(db, {
        productId: f.product.id,
        audience,
        unit,
        qty: f.product.moq,
        customerId: customer.id,
      });
      return { f, unit, price };
    }),
  );

  return (
    <div>
      <Heading as="h1">علاقه‌مندی‌ها</Heading>
      {priced.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-hairline bg-white p-8 text-center">
          <Text tone="muted">هنوز کالایی به علاقه‌مندی‌ها اضافه نشده است.</Text>
          <Link href="/shop" className="mt-4 inline-block font-bold text-cypress underline underline-offset-4">
            رفتن به فروشگاه
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {priced.map(({ f, unit, price }) => (
            <li key={f.wish.id} className="overflow-hidden rounded-xl border border-hairline bg-white">
              <Link href={`/products/${f.product.slug}`} className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={f.imageUrl ?? '/brand/pattern/LOOMA_Pattern_Weave_Full_v1.0.svg'}
                  alt=""
                  loading="lazy"
                  className="h-40 w-full object-cover"
                />
              </Link>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/products/${f.product.slug}`} className="font-extrabold text-charcoal hover:text-cypress">
                    {f.product.nameFa}
                  </Link>
                  {f.product.isDemo && <Badge tone="demo">نمایشی</Badge>}
                </div>
                <p className="mt-1 font-mono text-xs text-stone ltr-id">{f.product.sku}</p>
                <p className="mt-2 text-sm text-stone">
                  {price != null
                    ? <>از {formatToman(price)} / {SELLING_UNIT_LABELS_FA[unit]}</>
                    : 'برای این واحد قیمتی ثبت نشده است'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <form action={addToCartAction}>
                    <input type="hidden" name="productId" value={f.product.id} />
                    <input type="hidden" name="slug" value={f.product.slug} />
                    <input type="hidden" name="unit" value={unit} />
                    <input type="hidden" name="qty" value={f.product.moq} />
                    <Button type="submit" size="sm">افزودن به سبد</Button>
                  </form>
                  <form action={toggleFavoriteAction}>
                    <input type="hidden" name="productId" value={f.product.id} />
                    <input type="hidden" name="variantId" value={f.wish.variantId ?? ''} />
                    <input type="hidden" name="back" value="/account/favorites" />
                    <Button type="submit" size="sm" variant="ghost" className="text-error">حذف از علاقه‌مندی‌ها</Button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
