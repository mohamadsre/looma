import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db/client';
import { getOptionalCartId, removeItemAction, updateQtyAction } from './actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';
import { formatNumber, formatToman } from '@/lib/format';
import { effectiveOrderStep } from '@/lib/pricing-core';
import { whatsappUrl } from '@/lib/site';
import { getSessionCustomer } from '@/lib/auth';
import { getCartView } from '@/modules/cart/service';
import { audienceForCustomer } from '@/modules/customers/service';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'سبد خرید' };

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const db = await getDb();
  const { error } = await searchParams;
  const cartId = await getOptionalCartId();

  let audience: 'retail' | 'professional' | 'wholesale' = 'retail';
  let customerId: string | null = null;
  const session = await getSessionCustomer(db).catch(() => null);
  if (session?.customer) {
    audience = audienceForCustomer(session.customer);
    customerId = session.customer.id;
  }

  const view = cartId ? await getCartView(db, cartId, audience, customerId) : { items: [], subtotalToman: 0, hasUnpriced: false };

  const whatsappHref =
    view.items.length > 0
      ? whatsappUrl(
          `سلام لوما. سفارش من از سایت:\n${view.items
            .map((i) => `- ${i.nameFa}${i.variantNameFa ? ` (${i.variantNameFa})` : ''}: ${i.qty} ${SELLING_UNIT_LABELS_FA[i.unit]}`)
            .join('\n')}\nجمع اقلام: ${formatToman(view.subtotalToman)}`,
        )
      : null;

  return (
    <Container className="py-10 lg:py-14">
      <Heading as="h1">سبد خرید</Heading>
      {error === 'invalid_step' && (
        <p role="alert" className="mt-4 rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          تعداد انتخابی باید مضرب گام سفارش کالا باشد؛ مقدار را اصلاح کنید.
        </p>
      )}
      {error === 'below_moq' && (
        <p role="alert" className="mt-4 rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          تعداد انتخابی کمتر از حداقل سفارش این کالا است.
        </p>
      )}
      {audience !== 'retail' && (
        <p className="mt-3">
          <Badge tone="demo">
            {audience === 'wholesale' ? 'قیمت‌های عمده (حساب تجاری تأییدشده)' : 'قیمت‌های حرفه‌ای (خیاط/مزون)'}
          </Badge>
        </p>
      )}

      {view.items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-hairline bg-white p-10 text-center">
          <Heading as="h3">سبد خرید خالی است</Heading>
          <Text tone="muted" className="mt-3">
            از فروشگاه پارچه انتخاب کنید و به سبد اضافه کنید.
          </Text>
          <div className="mt-6">
            <Button href="/shop">رفتن به فروشگاه</Button>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <section aria-label="اقلام سبد" className="space-y-4">
            {view.items.map((item) => (
              <article key={item.id} className="flex gap-4 rounded-xl border border-hairline bg-white p-4">
                <Link href={`/products/${item.slug}`} className="shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl ?? '/brand/pattern/LOOMA_Pattern_Weave_Full_v1.0.svg'}
                    alt=""
                    className="h-24 w-24 rounded-lg border border-hairline object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link href={`/products/${item.slug}`} className="font-extrabold text-charcoal hover:text-cypress">
                        {item.nameFa}
                      </Link>
                      <p className="mt-0.5 text-sm text-stone">
                        <span className="font-mono ltr-id">{item.sku}</span>
                        {item.variantNameFa && <span> · {item.variantNameFa}</span>} · واحد:{' '}
                        {SELLING_UNIT_LABELS_FA[item.unit as SellingUnit]}
                      </p>
                    </div>
                    <p className="font-extrabold text-cypress">
                      {item.lineTotalToman != null ? formatToman(item.lineTotalToman) : 'قیمت نامشخص'}
                    </p>
                  </div>
                  {item.unitPriceToman != null ? (
                    <p className="mt-1 text-sm text-stone">هر واحد: {formatToman(item.unitPriceToman)}</p>
                  ) : (
                    <p className="mt-1 text-sm font-bold text-warning">
                      برای این واحد/تعداد قیمت ثبت نشده است؛ ممکن است پس از تأیید تأمین‌کننده مشخص شود.
                    </p>
                  )}
                  {item.tierMinQty != null && item.tierMinQty > 1 && (
                    <p className="mt-1 text-sm font-bold text-cypress">
                      پلهٔ قیمت عمده: از {formatNumber(item.tierMinQty)}{' '}
                      {SELLING_UNIT_LABELS_FA[item.unit as SellingUnit]} به بالا
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <form action={updateQtyAction} noValidate className="flex items-center gap-2">
                      <input type="hidden" name="itemId" value={item.id} />
                      <label htmlFor={`qty-${item.id}`} className="text-sm font-bold text-charcoal">
                        تعداد
                      </label>
                      <input
                        id={`qty-${item.id}`}
                        name="qty"
                        type="number"
                        min={0}
                        step={effectiveOrderStep(item.orderStep, item.unit)}
                        defaultValue={item.qty}
                        className="h-10 w-24 rounded-lg border border-hairline px-2 text-center font-mono text-charcoal focus:border-gold focus:outline-none"
                      />
                      <Button type="submit" size="sm" variant="outline">
                        ثبت تعداد
                      </Button>
                    </form>
                    <form action={removeItemAction}>
                      <input type="hidden" name="itemId" value={item.id} />
                      <Button type="submit" size="sm" variant="ghost" className="text-error">
                        حذف
                      </Button>
                    </form>
                  </div>
                </div>
              </article>
            ))}
          </section>

          <aside aria-label="خلاصه خرید" className="h-fit rounded-xl border border-hairline bg-white p-6 lg:sticky lg:top-40">
            <Heading as="h3">خلاصه خرید</Heading>
            <div className="mt-4 space-y-2 text-[15px]">
              <p className="flex items-center justify-between">
                <span className="text-stone">جمع اقلام</span>
                <span className="font-extrabold text-charcoal">{formatToman(view.subtotalToman)}</span>
              </p>
              <p className="flex items-center justify-between">
                <span className="text-stone">هزینه ارسال</span>
                <span className="text-stone">در تسویه محاسبه می‌شود</span>
              </p>
            </div>
            {view.hasUnpriced && (
              <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-sm font-bold leading-6 text-warning">
                برخی اقلام هنوز قیمت قطعی ندارند و در جمع بالا لحاظ نشده‌اند؛ قیمت نهایی پس از تأیید تأمین‌کننده اعلام می‌شود.
              </p>
            )}
            <Button size="lg" className="mt-6 w-full" href={session ? '/checkout' : '/login?next=/checkout'}>
              ادامه و تسویه خرید
            </Button>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex w-full items-center justify-center rounded-lg border border-[#25D366]/70 bg-white px-4 py-3 text-sm font-bold text-[#128C4B] transition-colors hover:bg-[#25D366]/10"
              >
                ثبت سفارش از طریق واتساپ
              </a>
            )}
            <p className="mt-3 text-center text-xs leading-6 text-stone">
              برای تسویه وارد حساب خود شوید؛ پرداخت آنلاین پس از پیکربندی درگاه فعال می‌شود.
            </p>
          </aside>
        </div>
      )}
    </Container>
  );
}
