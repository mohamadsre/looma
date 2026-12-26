import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { reorderAction } from '../../actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatDateTimeFa, formatToman } from '@/lib/format';
import { getSessionCustomer } from '@/lib/auth';
import { getOrderForCustomer } from '@/modules/orders/service';
import { ORDER_STATUS_LABELS_FA } from '@/modules/orders/types';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';

export const dynamic = 'force-dynamic';

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: 'پرداخت نشده',
  pending: 'در انتظار پرداخت',
  paid: 'پرداخت شده',
  failed: 'ناموفق',
  refunded: 'بازپرداخت شده',
  disabled: 'در انتظار پیکربندی درگاه — پرداخت آنلاین فعال نیست',
};

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const { created } = await searchParams;
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.customer) redirect('/login?next=/account/orders');
  const detail = await getOrderForCustomer(db, id, session.customer.id);
  if (!detail) notFound();
  const { order, items, payments } = detail;
  const address = order.addressSnapshot as {
    province?: string;
    city?: string;
    line?: string;
    postalCode?: string | null;
  } | null;

  return (
    <div className="space-y-8">
      <div>
        <Heading as="h1">
          سفارش <span className="font-mono text-2xl ltr-id">{order.id.slice(0, 8)}</span>
        </Heading>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-stone">
          {formatDateTimeFa(order.createdAt)}
          <Badge tone={order.hasSupplierItems ? 'demo' : 'neutral'}>
            {ORDER_STATUS_LABELS_FA[order.status as keyof typeof ORDER_STATUS_LABELS_FA] ?? order.status}
          </Badge>
          {order.trackingCode && (
            <span>
              کد رهگیری: <span className="font-mono font-bold text-charcoal ltr-id">{order.trackingCode}</span>
            </span>
          )}
          {order.carrierFa && (
            <span>
              شرکت حمل: <span className="font-bold text-charcoal">{order.carrierFa}</span>
            </span>
          )}
          {order.shippedAt && <span>ارسال‌شده در {formatDateFa(order.shippedAt)}</span>}
          {order.deliveredAt && <span>تحویل‌شده در {formatDateFa(order.deliveredAt)}</span>}
        </p>
      </div>

      {created && (
        <p role="status" className="rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-bold text-success">
          سفارش شما با موفقیت ثبت شد.
        </p>
      )}
      {order.hasSupplierItems && (
        <p role="status" className="rounded-lg border border-gold/60 bg-gold/10 px-4 py-3 text-sm font-bold leading-7 text-charcoal">
          این سفارش شامل کالای تأمین‌کننده‌ای است؛ موجودی و قیمت نهایی پیش از ارسال توسط فروش تأیید می‌شود و در صورت تغییر قیمت، قبل از پرداخت/ارسال اطلاع‌رسانی خواهد شد.
        </p>
      )}

      <section aria-label="اقلام سفارش" className="overflow-hidden rounded-xl border border-hairline bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-ivory text-start text-stone">
              <th scope="col" className="px-5 py-3 font-bold">کالا</th>
              <th scope="col" className="px-5 py-3 font-bold">تعداد</th>
              <th scope="col" className="px-5 py-3 font-bold">قیمت واحد</th>
              <th scope="col" className="px-5 py-3 font-bold">جمع</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-hairline">
                <td className="px-5 py-3">
                  <span className="font-bold text-charcoal">{item.nameFaSnapshot}</span>
                  <span className="block text-xs text-stone">
                    <span className="font-mono ltr-id">{item.skuSnapshot}</span>
                    {item.verificationStatus === 'pending' && ' · در انتظار تأیید تأمین‌کننده'}
                    {item.lotId && (
                      <>
                        {' · '}لات <span className="font-mono ltr-id">{item.lotId.slice(0, 8)}</span>
                      </>
                    )}
                  </span>
                </td>
                <td className="px-5 py-3">
                  {item.qty.toLocaleString('fa-IR')} {SELLING_UNIT_LABELS_FA[item.unit as SellingUnit]}
                </td>
                <td className="px-5 py-3">{formatToman(item.unitPriceToman)}</td>
                <td className="px-5 py-3 font-extrabold text-charcoal">{formatToman(item.lineTotalToman)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section aria-label="خلاصه مالی" className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">خلاصه مالی</Heading>
          <dl className="mt-4 space-y-2.5 text-[15px]">
            <div className="flex justify-between"><dt className="text-stone">جمع اقلام</dt><dd className="font-bold">{formatToman(order.subtotalToman)}</dd></div>
            {order.discountToman > 0 && (
              <div className="flex justify-between"><dt className="text-stone">تخفیف</dt><dd className="font-bold text-success">− {formatToman(order.discountToman)}</dd></div>
            )}
            <div className="flex justify-between"><dt className="text-stone">ارسال</dt><dd className="font-bold">{order.shippingToman === 0 ? 'رایگان (تحویل از انبار)' : formatToman(order.shippingToman)}</dd></div>
            <div className="flex justify-between border-t border-hairline pt-3 text-base">
              <dt className="font-extrabold">قابل پرداخت</dt>
              <dd className="font-extrabold text-cypress">{formatToman(order.totalToman)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm leading-7 text-stone">
            وضعیت پرداخت: <strong className="text-charcoal">{PAYMENT_LABELS[payments[0]?.status ?? order.paymentStatus] ?? order.paymentStatus}</strong>
            {payments[0] && payments[0].provider !== 'disabled' && (
              <span> · درگاه: <span className="font-mono ltr-id">{payments[0].provider}</span></span>
            )}
          </p>
          <Text tone="muted" className="mt-2 text-sm">
            پرداخت آنلاین تا پیکربندی و تست درگاه واقعی فعال نمی‌شود؛ سفارش‌های فروشگاه در این مرحله با هماهنگی فروش نهایی می‌شوند.
          </Text>
        </section>

        <section aria-label="نشانی تحویل" className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">نشانی تحویل</Heading>
          {address ? (
            <p className="mt-4 leading-8 text-charcoal">
              {address.province}، {address.city}، {address.line}
              {address.postalCode && (
                <span className="block text-stone">
                  کد پستی: <span className="font-mono ltr-id">{address.postalCode}</span>
                </span>
              )}
            </p>
          ) : (
            <Text tone="muted" className="mt-4 text-sm">نشانی ثبت نشده است.</Text>
          )}
          {order.customerNote && (
            <p className="mt-4 rounded-lg bg-ivory p-3 text-sm leading-7 text-charcoal">یادداشت شما: {order.customerNote}</p>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <form action={reorderAction}>
          <input type="hidden" name="orderId" value={order.id} />
          <Button type="submit" variant="outline">
            خرید مجدد این سفارش
          </Button>
        </form>
        <Link href="/account/orders" className="inline-flex h-11 items-center rounded-lg px-4 text-sm font-bold text-cypress hover:bg-white">
          بازگشت به سفارش‌ها
        </Link>
      </div>
    </div>
  );
}
