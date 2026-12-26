import Link from 'next/link';
import { getDb } from '@/db/client';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatNumber, formatToman } from '@/lib/format';
import { cn } from '@/lib/cn';
import { listAdminOrders } from '@/modules/admin/service';
import { ORDER_STATUS_LABELS_FA, type OrderStatus } from '@/modules/orders/types';

export const dynamic = 'force-dynamic';

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: 'پرداخت نشده',
  pending: 'در انتظار پرداخت',
  paid: 'پرداخت شده',
  failed: 'ناموفق',
  refunded: 'بازپرداخت شده',
};

const STATUS_TONE: Partial<Record<OrderStatus, BadgeTone>> = {
  delivered: 'success',
  shipped: 'success',
  cancelled: 'error',
  refunded: 'neutral',
  supplier_verification: 'demo',
  pending_payment: 'demo',
};

const ALL_STATUSES = Object.keys(ORDER_STATUS_LABELS_FA) as OrderStatus[];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status, q } = await searchParams;
  const db = await getDb();
  const rows = await listAdminOrders(db, { status: status || undefined, q: q || undefined });

  const chip = (href: string, label: string, active: boolean) => (
    <Link
      key={label}
      href={href}
      className={cn(
        'rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
        active ? 'border-cypress bg-cypress text-ivory' : 'border-hairline bg-white text-charcoal hover:border-gold',
      )}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <div>
        <Heading as="h2">سفارش‌ها</Heading>
        <Text tone="muted" className="mt-2 max-w-3xl leading-8">
          وضعیت سفارش، شرکت حمل و کد رهگیری را از اینجا به‌روز کنید؛ مشتری همان لحظه در پنل خود می‌بیند.
          پرداخت دستی (تا فعال شدن درگاه) هم از صفحه هر سفارش ثبت می‌شود.
        </Text>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {chip('/admin/orders', 'همه', !status)}
        {ALL_STATUSES.map((s) =>
          chip(`/admin/orders?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ''}`, ORDER_STATUS_LABELS_FA[s], status === s),
        )}
      </div>

      <form method="get" action="/admin/orders" className="flex flex-wrap items-center gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <input
          name="q"
          defaultValue={q ?? ''}
          placeholder="جستجو: کد رهگیری، نام کسب‌وکار یا موبایل…"
          className="h-11 w-80 max-w-full rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none"
        />
        <button type="submit" className="rounded-lg bg-cypress px-4 py-2.5 text-sm font-bold text-ivory hover:bg-charcoal">
          جستجو
        </button>
      </form>

      <section className="rounded-xl border border-hairline bg-white p-6">
        {rows.length === 0 ? (
          <Text tone="muted">سفارشی با این مشخصات پیدا نشد.</Text>
        ) : (
          <ul className="divide-y divide-hairline">
            {rows.map(({ order, businessName, phone, customerName }) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <Link href={`/admin/orders/${order.id}`} className="font-extrabold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                    {businessName ?? customerName ?? 'مشتری'}
                  </Link>
                  <span className="ms-3 text-stone">
                    {formatDateFa(order.createdAt)} · جمع: {formatToman(order.totalToman)} · {PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}
                  </span>
                  <span className="ms-3 text-xs text-stone">
                    {phone ? <span className="font-mono ltr-id">{phone}</span> : ''}
                    {order.trackingCode ? ` · رهگیری: ${order.trackingCode}` : ''}
                  </span>
                </div>
                <Badge tone={STATUS_TONE[order.status as OrderStatus] ?? 'neutral'}>
                  {ORDER_STATUS_LABELS_FA[order.status as OrderStatus] ?? order.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-stone">{formatNumber(rows.length)} سفارش</p>
      </section>
    </div>
  );
}
