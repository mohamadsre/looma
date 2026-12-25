import Link from 'next/link';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateTimeFa, formatNumber } from '@/lib/format';
import { dashboardStats } from '@/modules/admin/service';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const db = await getDb();
  const stats = await dashboardStats(db);

  const cards = [
    { label: 'مشتریان', value: stats.customers, href: '/admin/customers' },
    { label: 'درخواست عمده در انتظار بررسی', value: stats.wholesalePending, href: '/admin/customers?wholesaleStatus=pending' },
    { label: 'استعلام عمده جدید', value: stats.quotationsRequested, href: '/admin/quotations' },
    { label: 'سفارش‌ها', value: stats.orders, href: '/admin/customers' },
  ] as const;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="rounded-xl border border-hairline bg-white p-6 transition-shadow hover:shadow-md"
          >
            <p className="text-3xl font-black text-cypress">{formatNumber(c.value)}</p>
            <p className="mt-2 text-sm font-bold text-stone">{c.label}</p>
          </Link>
        ))}
      </div>

      <section aria-label="آخرین رویدادهای ثبت‌شده" className="overflow-hidden rounded-xl border border-hairline bg-white">
        <div className="border-b border-hairline bg-ivory px-5 py-3">
          <Heading as="h3">آخرین رویدادها (Audit Log)</Heading>
        </div>
        {stats.recentAudit.length === 0 ? (
          <p className="px-5 py-4 text-sm text-stone">هنوز رویدادی ثبت نشده است.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {stats.recentAudit.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span className="flex items-center gap-2">
                  <Badge tone="neutral">{a.action}</Badge>
                  <span className="text-stone">{a.entityType}</span>
                </span>
                <time className="text-stone">{formatDateTimeFa(a.createdAt)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Text tone="muted" className="text-sm">
        همه اعداد این داشبورد مستقیم از دیتابیس خوانده می‌شوند؛ آمار ساختگی نمایش داده نمی‌شود.
      </Text>
    </div>
  );
}
