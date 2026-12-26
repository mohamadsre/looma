import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { placeOrderAction } from './actions';
import { getOptionalCartId } from '@/app/cart/actions';
import { CheckoutForm } from '@/components/checkout/checkout-form';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';
import { getSessionCustomer } from '@/lib/auth';
import { SHIPPING_METHODS } from '@/lib/shipping';
import { getCartView } from '@/modules/cart/service';
import { audienceForCustomer, listAddresses } from '@/modules/customers/service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'تسویه خرید' };

const ERROR_MESSAGES: Record<string, string> = {
  empty_cart: 'سبد خرید خالی است.',
  unpriced: 'برای یک یا چند کالا قیمت این واحد/تعداد ثبت نشده است.',
  insufficient_stock: 'موجودی انبار برای یکی از کالاها کافی نیست.',
  below_moq: 'تعداد سفارش کمتر از حداقل مجاز یک کالاست.',
  invalid_unit: 'واحد فروش یکی از کالاها نامعتبر است.',
  product_unavailable: 'یکی از کالاهای سبد در دسترس نیست.',
  invalid_discount: 'کد تخفیف معتبر نیست یا منقضی شده است.',
  discount_min_subtotal: 'مبلغ سفارش به حداقل مبلغ لازم برای این کد نمی‌رسد.',
  discount_exhausted: 'سقف استفاده از این کد تخفیف تکمیل شده است.',
  discount_per_customer_limit: 'از سقف استفادهٔ مجاز این کد برای حساب شما استفاده شده است.',
  address: 'نشانی تحویل کامل نیست یا یافت نشد.',
  shipping: 'روش ارسال انتخابی معتبر نیست.',
  invalid: 'اطلاعات فرم کامل نیست.',
  failed: 'ثبت سفارش انجام نشد؛ دوباره تلاش کنید.',
  order_processing: 'سفارش شما در حال ثبت است؛ پس از چند ثانیه نتیجه را در سفارش‌های من بررسی کنید.',
  idempotency_conflict: 'ثبت سفارش با اطلاعات متفاوت تکرار شد؛ صفحه را تازه‌سازی کنید و دوباره تلاش کنید.',
  credit_limit: 'سقف اعتبار شما برای ثبت این سفارش کافی نیست. پس از تسویه صورت‌حساب‌های باز یا هماهنگی با فروش برای افزایش سقف اعتبار، دوباره تلاش کنید.',
  quota_exceeded: 'سهمیه خرید ماهانه شما برای ثبت این سفارش کافی نیست. برای هماهنگی سهمیه بیشتر با فروش در تماس باشید.',
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.user || !session.customer) redirect('/login?next=/checkout');
  const { customer } = session;
  const audience = audienceForCustomer(customer);

  const cartId = await getOptionalCartId();
  const view = cartId
    ? await getCartView(db, cartId, audience, customer.id)
    : { items: [], subtotalToman: 0, hasUnpriced: false };
  const saved = await listAddresses(db, customer.id);

  return (
    <Container className="py-10 lg:py-14">
      <Heading as="h1">تسویه خرید</Heading>
      {error && ERROR_MESSAGES[error] && (
        <p role="alert" className="mt-6 rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          {ERROR_MESSAGES[error]}
        </p>
      )}

      {view.items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-hairline bg-white p-8 text-center">
          <Text tone="muted">سبد خرید خالی است و چیزی برای تسویه وجود ندارد.</Text>
          <div className="mt-5">
            <Button href="/shop">رفتن به فروشگاه</Button>
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <CheckoutForm
            addresses={saved.map((a) => ({
              id: a.id,
              labelFa: `${a.title ? `${a.title} — ` : ''}${a.province}، ${a.city}، ${a.line}`,
              isDefault: a.isDefault,
            }))}
            shippingMethods={SHIPPING_METHODS}
            subtotalToman={view.subtotalToman}
            hasUnpriced={view.hasUnpriced}
            action={placeOrderAction}
          />
        </div>
      )}
    </Container>
  );
}
