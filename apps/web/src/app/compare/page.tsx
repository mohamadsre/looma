import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db/client';
import { AvailabilityBadge } from '@/components/catalog/availability-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';
import { formatNumber, formatToman } from '@/lib/format';
import { getProductsByIds } from '@/modules/catalog/service';
import { SELLING_UNIT_LABELS_FA, supplySourceLabel, type SellingUnit } from '@/modules/catalog/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'مقایسه پارچه‌ها',
  description: 'مقایسه کنار هم مشخصات فنی، قیمت پلکانی و وضعیت موجودی دو پارچه در لوما.',
  robots: { index: false, follow: true },
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids } = await searchParams;
  const idList = (ids ?? '').split(',').map((v) => v.trim()).filter(Boolean).slice(0, 3);
  const db = await getDb();
  const products = idList.length ? await getProductsByIds(db, idList) : [];

  const rows: [string, (p: (typeof products)[number]) => string][] = [
    ['جنس (ترکیب الیاف)', (p) => p.composition ?? 'ثبت نشده'],
    ['عرض', (p) => (p.widthCm != null ? `${formatNumber(p.widthCm)} سانتی‌متر` : 'ثبت نشده')],
    ['وزن (GSM)', (p) => (p.gsm != null ? formatNumber(p.gsm) : 'ثبت نشده')],
    ['نوع بافت', (p) => p.weaveType ?? 'ثبت نشده'],
    ['رنگ', (p) => p.colorFa ?? 'ثبت نشده'],
    ['طرح', (p) => p.pattern ?? 'ثبت نشده'],
    ['کاربرد', (p) => p.applicationFa ?? 'ثبت نشده'],
    ['منشأ تأمین', (p) => supplySourceLabel(p.supplySourceType) ?? 'ثبت نشده'],
    ['حداقل سفارش', (p) => `${formatNumber(p.moq)} ${(p.sellingUnits as SellingUnit[])?.[0] ? SELLING_UNIT_LABELS_FA[(p.sellingUnits as SellingUnit[])[0]] : ''}`],
    ['واحدهای فروش', (p) => ((p.sellingUnits as SellingUnit[]) ?? []).map((u) => SELLING_UNIT_LABELS_FA[u]).join('، ') || 'ثبت نشده'],
    ['نمونه', (p) => (p.sampleAvailable ? 'قابل سفارش' : 'ثبت نشده')],
    ['قیمت از (خرده)', (p) => (p.retailFromToman != null ? formatToman(p.retailFromToman) : 'ثبت نشده است')],
  ];

  return (
    <Container className="py-10 lg:py-14">
      <Heading as="h1">مقایسه پارچه‌ها</Heading>
      {products.length < 2 ? (
        <div className="mt-8 rounded-xl border border-dashed border-hairline bg-white p-8 text-center">
          <Text tone="muted" className="leading-8">
            برای مقایسه، از دکمه «مقایسه» روی کارت هر کالا (حداکثر ۳ پارچه) انتخاب کنید؛ سپس از سینی پایین صفحه مقایسه را ببینید.
          </Text>
          <div className="mt-5">
            <Button href="/shop">رفتن به فروشگاه</Button>
          </div>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-xl border border-hairline bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="bg-ivory">
                <th scope="col" className="px-4 py-3 text-start font-bold text-stone">مشخصه</th>
                {products.map((p) => (
                  <th key={p.id} scope="col" className="px-4 py-3 text-start">
                    <Link href={`/products/${p.slug}`} className="font-extrabold text-charcoal hover:text-cypress">
                      {p.nameFa}
                    </Link>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {p.supplySourceType === 'looma_exclusive' && <Badge tone="success">تولید اختصاصی LOOMA</Badge>}
                      {p.isDemo && <Badge tone="demo">نمایشی</Badge>}
                    </span>
                    <span className="mt-1 block font-mono text-xs font-normal text-stone ltr-id">{p.sku}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-hairline">
                <th scope="row" className="px-4 py-3 text-start font-bold text-charcoal">وضعیت موجودی</th>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-3"><AvailabilityBadge availability={p.availability} /></td>
                ))}
              </tr>
              {rows.map(([label, get]) => (
                <tr key={label} className="border-t border-hairline">
                  <th scope="row" className="px-4 py-3 text-start font-bold text-charcoal">{label}</th>
                  {products.map((p) => (
                    <td key={p.id} className="px-4 py-3 leading-7 text-charcoal">{get(p)}</td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-hairline">
                <th scope="row" className="px-4 py-3 text-start font-bold text-charcoal">خرید</th>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-3">
                    <Button href={`/products/${p.slug}`} size="sm" variant="outline">مشاهده و خرید</Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </Container>
  );
}
