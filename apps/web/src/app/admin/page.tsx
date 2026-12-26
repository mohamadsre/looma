import Link from 'next/link';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa, formatDateTimeFa, formatNumber, formatToman } from '@/lib/format';
import { dashboardStats } from '@/modules/admin/service';
import {
  DASHBOARD_RANGE_LABELS_FA,
  DASHBOARD_RANGES,
  getDashboardAnalytics,
  INACTIVE_DAYS,
  LOW_STOCK_THRESHOLD,
  LOYAL_MIN_ORDERS,
  parseDashboardRange,
  type SeriesBucket,
} from '@/modules/admin/analytics';
import { ORDER_STATUS_LABELS_FA, type OrderStatus } from '@/modules/orders/types';

export const dynamic = 'force-dynamic';

function KpiCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-hairline bg-white p-5">
      <p className="text-2xl font-black text-cypress">{value}</p>
      <p className="mt-1 text-sm font-bold text-stone">{label}</p>
      {hint && <p className="mt-1 text-xs leading-5 text-stone">{hint}</p>}
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="overflow-hidden rounded-xl border border-hairline bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-hairline bg-ivory px-5 py-3">
        <Heading as="h3">{title}</Heading>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function EmptyNote({ text }: { text: string }) {
  return <p className="py-2 text-center text-sm text-stone">{text}</p>;
}

function SalesChart({ series, hourly }: { series: SeriesBucket[]; hourly: boolean }) {
  const max = Math.max(1, ...series.map((b) => b.revenueToman));
  const labelEvery = Math.max(1, Math.ceil(series.length / 8));
  return (
    <div>
      <div className="flex h-44 items-end gap-1" role="img" aria-label="نمودار میله‌ای فروش بازه انتخاب‌شده">
        {series.map((b, i) => (
          <div
            key={i}
            className="min-w-0 max-w-28 flex-1 rounded-t bg-cypress/80"
            style={{ height: `${Math.max(2, Math.round((b.revenueToman / max) * 100))}%` }}
            title={`${hourly ? `ساعت ${formatNumber(Number(b.label))}` : formatDateFa(b.start)} — ${formatToman(b.revenueToman)} (${formatNumber(b.orders)} سفارش)`}
          />
        ))}
      </div>
      <div className="mt-2 flex gap-1 text-[10px] text-stone">
        {series.map((b, i) => (
          <span key={i} className="min-w-0 flex-1 truncate text-center">
            {i % labelEvery === 0 ? (hourly ? formatNumber(Number(b.label)) : formatDateFa(b.start)) : ''}
          </span>
        ))}
      </div>
      <p className="mt-2 text-xs text-stone">
        {hourly ? 'ساعت‌های روز (تهران)' : series.length > 14 ? 'هر میله یک هفته' : 'هر میله یک روز (تهران)'}
      </p>
    </div>
  );
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const range = parseDashboardRange((await searchParams).range);
  const db = await getDb();
  const [stats, a] = await Promise.all([dashboardStats(db), getDashboardAnalytics(db, range)]);

  const opsCards = [
    { label: 'مشتریان', value: stats.customers, href: '/admin/customers' },
    { label: 'درخواست عمده در انتظار بررسی', value: stats.wholesalePending, href: '/admin/customers?wholesaleStatus=pending' },
    { label: 'استعلام عمده جدید', value: stats.quotationsRequested, href: '/admin/quotations' },
    { label: 'کل سفارش‌ها', value: stats.orders, href: '/admin/orders' },
  ] as const;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading as="h2">داشبورد مدیرعامل</Heading>
          <Text tone="muted" className="mt-1 text-sm">
            فروش، سود و مشتریان بر اساس دادهٔ واقعی سفارش‌ها محاسبه می‌شوند.
          </Text>
        </div>
        <nav className="flex flex-wrap gap-2" aria-label="بازه زمانی گزارش">
          {DASHBOARD_RANGES.map((r) => (
            <Link
              key={r}
              href={r === '30d' ? '/admin' : `/admin?range=${r}`}
              aria-current={range === r ? 'true' : undefined}
              className={
                'rounded-full border px-4 py-2 text-sm font-bold transition-colors ' +
                (range === r
                  ? 'border-cypress bg-cypress text-ivory'
                  : 'border-hairline bg-white text-charcoal hover:border-gold')
              }
            >
              {DASHBOARD_RANGE_LABELS_FA[r]}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {opsCards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="rounded-xl border border-hairline bg-white p-5 transition-shadow hover:shadow-md"
          >
            <p className="text-2xl font-black text-charcoal">{formatNumber(c.value)}</p>
            <p className="mt-1 text-sm font-bold text-stone">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          label="فروش بازه (مبلغ سفارش‌ها)"
          value={formatToman(a.revenueToman)}
          hint="سفارش‌های لغوشده و بازپرداخت‌شده حذف شده‌اند"
        />
        <KpiCard
          label="سود ناخالص بازه"
          value={formatToman(a.profitToman)}
          hint={`بر اساس هزینهٔ خرید ثبت‌شده هنگام سفارش · ${formatNumber(a.itemsKnownCost)} از ${formatNumber(a.itemsTotal)} قلم`}
        />
        <KpiCard label="تعداد سفارش در بازه" value={formatNumber(a.ordersCount)} />
        <KpiCard label="میانگین ارزش سفارش" value={formatToman(a.averageOrderToman)} />
        <KpiCard
          label={range === 'all' ? 'کل مشتریان ثبت‌شده' : 'مشتری جدید در بازه'}
          value={formatNumber(a.newCustomers)}
        />
        <KpiCard
          label="سهم فروش تجاری (سطح ۲ و ۳)"
          value={a.businessSharePercent == null ? '—' : `${formatNumber(a.businessSharePercent)}٪`}
          hint={a.ordersCount > 0 ? `معادل ${formatToman(a.businessRevenueToman)} از فروش بازه` : undefined}
        />
      </div>

      <Section title="روند فروش">
        {a.ordersCount === 0 ? (
          <EmptyNote text="در این بازه سفارشی ثبت نشده است." />
        ) : (
          <SalesChart series={a.series} hourly={range === 'today'} />
        )}
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="سود ناخالص به تفکیک محصول">
          {a.byProduct.length === 0 ? (
            <EmptyNote text="در این بازه فروش محصولی ثبت نشده است." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-right text-xs text-stone">
                  <th className="pb-2 font-bold">کالا</th>
                  <th className="pb-2 text-left font-bold">فروش</th>
                  <th className="pb-2 text-left font-bold">سود ناخالص</th>
                  <th className="pb-2 text-left font-bold">تعداد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {a.byProduct.map((p) => (
                  <tr key={p.productId}>
                    <td className="py-2.5">
                      <Link href={`/admin/products/${p.productId}`} className="font-bold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                        {p.nameFa}
                      </Link>
                      <span className="block text-xs text-stone" dir="ltr">{p.sku}</span>
                    </td>
                    <td className="py-2.5 text-left font-bold text-charcoal">{formatToman(p.revenueToman)}</td>
                    <td className="py-2.5 text-left font-extrabold text-cypress">{formatToman(p.profitToman)}</td>
                    <td className="py-2.5 text-left text-stone">{formatNumber(p.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        <Section title="سود ناخالص به تفکیک تأمین‌کننده">
          {a.bySupplier.length === 0 ? (
            <EmptyNote text="در این بازه فروشی از موجودی تأمین‌کنندگان با هزینهٔ ثبت‌شده وجود ندارد." />
          ) : (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-right text-xs text-stone">
                    <th className="pb-2 font-bold">تأمین‌کننده</th>
                    <th className="pb-2 text-left font-bold">فروش</th>
                    <th className="pb-2 text-left font-bold">سود ناخالص</th>
                    <th className="pb-2 text-left font-bold">تعداد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {a.bySupplier.map((s) => (
                    <tr key={s.supplierId}>
                      <td className="py-2.5">
                        <Link href={`/admin/suppliers/${s.supplierId}`} className="font-bold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                          {s.name}
                        </Link>
                      </td>
                      <td className="py-2.5 text-left font-bold text-charcoal">{formatToman(s.revenueToman)}</td>
                      <td className="py-2.5 text-left font-extrabold text-cypress">{formatToman(s.profitToman)}</td>
                      <td className="py-2.5 text-left text-stone">{formatNumber(s.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-xs leading-6 text-stone">
                سود هر تأمین‌کننده از هزینهٔ خرید ثبت‌شده روی قلم‌های سفارش محاسبه می‌شود؛ اقلام بدون هزینهٔ ثبت‌شده در این جدول نمی‌آیند.
              </p>
            </>
          )}
        </Section>

        <Section title="پرفروش‌ترین طرح‌ها (بر اساس تعداد)">
          {a.topProductsByQty.length === 0 ? (
            <EmptyNote text="داده‌ای در این بازه وجود ندارد." />
          ) : (
            <ul className="divide-y divide-hairline text-sm">
              {a.topProductsByQty.map((p, i) => (
                <li key={p.productId} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="flex items-center gap-2">
                    <span className="font-black text-gold">{formatNumber(i + 1)}</span>
                    <span>
                      <span className="font-bold text-charcoal">{p.nameFa}</span>
                      <span className="block text-xs text-stone" dir="ltr">{p.sku}</span>
                    </span>
                  </span>
                  <span className="text-left">
                    <span className="block font-extrabold text-charcoal">{formatNumber(p.qty)}</span>
                    <span className="block text-xs text-stone">{formatToman(p.revenueToman)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="پرفروش‌ترین رنگ / مدل">
          {a.topVariants.length === 0 ? (
            <EmptyNote text="در این بازه فروشی با مدل/رنگ مشخص ثبت نشده است." />
          ) : (
            <ul className="divide-y divide-hairline text-sm">
              {a.topVariants.map((v, i) => (
                <li key={v.variantId} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="flex items-center gap-2 font-bold text-charcoal">
                    <span className="font-black text-gold">{formatNumber(i + 1)}</span>
                    {v.nameFa}
                  </span>
                  <span className="font-extrabold text-charcoal">{formatNumber(v.qty)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title={`مشتریان وفادار (حداقل ${formatNumber(LOYAL_MIN_ORDERS)} سفارش)`}
          action={<Badge tone="success">{formatNumber(a.loyalCount)} مشتری</Badge>}
        >
          {a.loyalCustomers.length === 0 ? (
            <EmptyNote text={`هنوز مشتری با حداقل ${formatNumber(LOYAL_MIN_ORDERS)} سفارش وجود ندارد.`} />
          ) : (
            <ul className="divide-y divide-hairline text-sm">
              {a.loyalCustomers.map((c) => (
                <li key={c.customerId} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <span>
                    <Link href={`/admin/customers/${c.customerId}`} className="font-bold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                      {c.label}
                    </Link>
                    <span className="block text-xs text-stone" dir="ltr">{c.phone}</span>
                  </span>
                  <span className="text-left">
                    <span className="block font-extrabold text-charcoal">{formatToman(c.spendToman)}</span>
                    <span className="block text-xs text-stone">{formatNumber(c.ordersCount)} سفارش</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title={`مشتریان غیرفعال (بیش از ${formatNumber(INACTIVE_DAYS)} روز بدون خرید)`}
          action={<Badge tone="demo">{formatNumber(a.inactiveCount)} مشتری</Badge>}
        >
          {a.inactiveCustomers.length === 0 ? (
            <EmptyNote text="مشتری غیرفعالی در این تعریف وجود ندارد." />
          ) : (
            <ul className="divide-y divide-hairline text-sm">
              {a.inactiveCustomers.map((c) => (
                <li key={c.customerId} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <span>
                    <Link href={`/admin/customers/${c.customerId}`} className="font-bold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                      {c.label}
                    </Link>
                    <span className="block text-xs text-stone" dir="ltr">{c.phone}</span>
                  </span>
                  <span className="text-left">
                    <span className="block font-bold text-charcoal">آخرین خرید: {formatDateFa(c.lastOrderAt)}</span>
                    <span className="block text-xs text-stone">{formatNumber(c.ordersCount)} سفارش در مجموع</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="سفارش‌های در انتظار تأمین"
          action={
            <Link href="/admin/orders" className="text-sm font-bold text-cypress underline underline-offset-4">
              مشاهده همه سفارش‌ها
            </Link>
          }
        >
          {a.pendingSupplyCount === 0 ? (
            <EmptyNote text="سفارش بازی با اقلام تأمین‌کننده وجود ندارد." />
          ) : (
            <>
              <p className="mb-3 text-sm font-bold text-charcoal">
                {formatNumber(a.pendingSupplyCount)} سفارش در انتظار تأمین/تأیید است.
              </p>
              <ul className="divide-y divide-hairline text-sm">
                {a.pendingSupplyRecent.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <span>
                      <Link href={`/admin/orders/${o.id}`} className="font-bold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                        {o.customerLabel}
                      </Link>
                      <span className="ms-2 text-xs text-stone">{formatDateFa(o.createdAt)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Badge tone="demo">{ORDER_STATUS_LABELS_FA[o.status as OrderStatus] ?? o.status}</Badge>
                      <span className="font-bold text-charcoal">{formatToman(o.totalToman)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>

        <Section title={`کالای در حال اتمام انبار (موجودی فیزیکی ≤ ${formatNumber(LOW_STOCK_THRESHOLD)})`}>
          {a.lowStock.length === 0 ? (
            <EmptyNote text="کالایی در این محدوده وجود ندارد." />
          ) : (
            <ul className="divide-y divide-hairline text-sm">
              {a.lowStock.map((p) => (
                <li key={p.productId} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    <Link href={`/admin/products/${p.productId}`} className="font-bold text-charcoal underline-offset-4 hover:text-cypress hover:underline">
                      {p.nameFa}
                    </Link>
                    <span className="block text-xs text-stone" dir="ltr">{p.sku}</span>
                  </span>
                  <Badge tone="demo">{formatNumber(p.qty)} واحد در انبار</Badge>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="آخرین رویدادهای ثبت‌شده (Audit Log)">
        {stats.recentAudit.length === 0 ? (
          <EmptyNote text="هنوز رویدادی ثبت نشده است." />
        ) : (
          <ul className="divide-y divide-hairline text-sm">
            {stats.recentAudit.map((evt) => (
              <li key={evt.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="flex items-center gap-2">
                  <Badge tone="neutral">{evt.action}</Badge>
                  <span className="text-stone">{evt.entityType}</span>
                </span>
                <time className="text-stone">{formatDateTimeFa(evt.createdAt)}</time>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Text tone="muted" className="text-sm">
        تعاریف: فروش یعنی مجموع مبلغ سفارش‌های غیرلغوشده/غیربازپرداخت‌شده در بازه؛ سود ناخالص از هزینهٔ خرید ثبت‌شدهٔ هر قلم هنگام
        سفارش کم می‌شود؛ سهم تجاری بر اساس سطح فعلی حساب مشتری (سطح ۲ و ۳) محاسبه می‌شود؛ مشتری وفادار حداقل {formatNumber(LOYAL_MIN_ORDERS)}{' '}
        سفارش در کل دارد و غیرفعال یعنی بیش از {formatNumber(INACTIVE_DAYS)} روز از آخرین خریدش گذشته است. همه اعداد مستقیم از دیتابیس خوانده می‌شوند؛ آمار ساختگی نمایش داده نمی‌شود.
      </Text>
    </div>
  );
}
