import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db/client';
import { recordManualPaymentAction, updateOrderAction } from '../../actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatNumber, formatToman } from '@/lib/format';
import { getAdminOrder } from '@/modules/admin/service';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';
import { CUSTOMER_TYPE_LABELS_FA, type CustomerType } from '@/modules/customers/types';
import { getCustomerDebt } from '@/modules/orders/service';
import { ORDER_STATUS_LABELS_FA, type OrderStatus } from '@/modules/orders/types';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: 'پرداخت نشده',
  pending: 'در انتظار پرداخت',
  paid: 'پرداخت شده',
  failed: 'ناموفق',
  refunded: 'بازپرداخت شده',
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = await getDb();
  const detail = await getAdminOrder(db, id);
  if (!detail) notFound();
  const { order, items, customer, payments } = detail;
  const debt = customer ? await getCustomerDebt(db, customer.customer.id) : null;

  const addr = order.addressSnapshot as
    | { province?: string; city?: string; line?: string; title?: string }
    | null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Heading as="h2">سفارش {order.id.slice(0, 8)}…</Heading>
        <Badge tone={order.status === 'delivered' || order.status === 'shipped' ? 'success' : order.status === 'cancelled' ? 'error' : 'demo'}>
          {ORDER_STATUS_LABELS_FA[order.status as OrderStatus] ?? order.status}
        </Badge>
        <Badge tone="neutral">{PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}</Badge>
        <Link href="/admin/orders" className="text-sm font-bold text-cypress underline underline-offset-4">
          بازگشت به سفارش‌ها
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">مشتری</Heading>
          {customer ? (
            <dl className="mt-4 space-y-2 text-sm leading-7">
              <div>
                <dt className="font-bold text-stone">نام / کسب‌وکار</dt>
                <dd>
                  <Link href={`/admin/customers/${customer.customer.id}`} className="font-extrabold text-cypress underline-offset-4 hover:underline">
                    {customer.customer.businessName ?? customer.user?.name ?? '—'}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="font-bold text-stone">نوع حساب</dt>
                <dd>{CUSTOMER_TYPE_LABELS_FA[customer.customer.type as CustomerType] ?? customer.customer.type}</dd>
              </div>
              {customer.user && (
                <div>
                  <dt className="font-bold text-stone">موبایل</dt>
                  <dd className="font-mono ltr-id">{customer.user.phone}</dd>
                </div>
              )}
              {addr && (
                <div>
                  <dt className="font-bold text-stone">نشانی تحویل</dt>
                  <dd className="text-charcoal">
                    {[addr.province, addr.city, addr.line].filter(Boolean).join('، ')}
                  </dd>
                </div>
              )}
              {order.customerNote && (
                <div>
                  <dt className="font-bold text-stone">یادداشت مشتری</dt>
                  <dd>{order.customerNote}</dd>
                </div>
              )}
              {debt && debt.creditLimitToman != null && (
                <div className="rounded-lg bg-ivory px-4 py-3">
                  <span className="font-bold text-charcoal">مانده بدهی: </span>
                  {formatToman(debt.debtToman)}
                  <span className="text-stone"> از سقف اعتبار {formatToman(debt.creditLimitToman)}</span>
                </div>
              )}
            </dl>
          ) : (
            <Text tone="muted" className="mt-3">اطلاعات مشتری یافت نشد.</Text>
          )}
        </section>

        <section className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">اقلام و مبالغ</Heading>
          <ul className="mt-4 divide-y divide-hairline text-sm">
            {items.map(({ item }) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span>
                  <span className="font-bold text-charcoal">{item.nameFaSnapshot}</span>
                  <span className="ms-2 font-mono text-xs text-stone ltr-id">{item.skuSnapshot}</span>
                  <span className="ms-2 text-stone">
                    {formatNumber(item.qty)} {SELLING_UNIT_LABELS_FA[item.unit as SellingUnit] ?? item.unit} × {formatToman(item.unitPriceToman)}
                  </span>
                </span>
                <span className="font-extrabold text-charcoal">{formatToman(item.lineTotalToman)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-hairline pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-stone">جمع اقلام</dt><dd>{formatToman(order.subtotalToman)}</dd></div>
            {order.discountToman > 0 && (
              <div className="flex justify-between"><dt className="text-stone">تخفیف</dt><dd>−{formatToman(order.discountToman)}</dd></div>
            )}
            <div className="flex justify-between"><dt className="text-stone">ارسال</dt><dd>{formatToman(order.shippingToman)}</dd></div>
            <div className="flex justify-between text-base font-extrabold text-charcoal">
              <dt>مبلغ قابل پرداخت</dt><dd>{formatToman(order.totalToman)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <form action={updateOrderAction} className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">وضعیت سفارش و رهگیری باربری</Heading>
        <input type="hidden" name="orderId" value={order.id} />
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="status" className={labelClass}>وضعیت سفارش</label>
            <select id="status" name="status" defaultValue={order.status} className={inputClass}>
              {Object.entries(ORDER_STATUS_LABELS_FA).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="carrierFa" className={labelClass}>شرکت حمل / باربری</label>
            <input id="carrierFa" name="carrierFa" defaultValue={order.carrierFa ?? ''} className={inputClass} placeholder="مثلاً تیپاکس، پست، باربری…" />
          </div>
          <div>
            <label htmlFor="trackingCode" className={labelClass}>کد رهگیری</label>
            <input id="trackingCode" name="trackingCode" defaultValue={order.trackingCode ?? ''} className={inputClass} />
          </div>
        </div>
        <p className="mt-3 text-xs leading-6 text-stone">
          تاریخ ثبت: {formatDateFa(order.createdAt)}
          {order.shippedAt && ` · ارسال: ${formatDateFa(order.shippedAt)}`}
          {order.deliveredAt && ` · تحویل: ${formatDateFa(order.deliveredAt)}`}
        </p>
        <div className="mt-4">
          <Button type="submit" variant="outline">ذخیره وضعیت و رهگیری</Button>
        </div>
      </form>

      <section className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">پرداخت‌ها</Heading>
        {payments.length === 0 ? (
          <Text tone="muted" className="mt-3">پرداختی برای این سفارش ثبت نشده است.</Text>
        ) : (
          <ul className="mt-4 divide-y divide-hairline text-sm">
            {payments.map((pay) => (
              <li key={pay.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="text-stone">
                  {formatDateFa(pay.createdAt)} · {pay.provider === 'manual' ? 'دستی' : pay.provider} · {pay.status === 'paid' ? 'پرداخت شده' : pay.status}
                  {pay.providerRef ? ` · ${pay.providerRef}` : ''}
                </span>
                <span className="font-extrabold text-charcoal">{formatToman(pay.amountToman)}</span>
              </li>
            ))}
          </ul>
        )}
        <form action={recordManualPaymentAction} className="mt-5 grid gap-4 border-t border-hairline pt-5 sm:grid-cols-3">
          <input type="hidden" name="orderId" value={order.id} />
          <div>
            <label htmlFor="amountToman" className={labelClass}>مبلغ پرداخت (تومان) *</label>
            <input id="amountToman" name="amountToman" type="number" min={1} step={1} required defaultValue={order.totalToman} className={inputClass} />
          </div>
          <div>
            <label htmlFor="note" className={labelClass}>توضیح (رسید / انتقال)</label>
            <input id="note" name="note" className={inputClass} />
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="outline">ثبت پرداخت دستی</Button>
          </div>
        </form>
      </section>
    </div>
  );
}
