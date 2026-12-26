import type { Metadata } from 'next';
import { getDb } from '@/db/client';
import { ShopSection } from '@/components/catalog/shop-section';
import { getCategoryBySlug, getFacetValues, listProducts } from '@/modules/catalog/service';
import { parseShopParams } from './params';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const raw = await searchParams;
  const hasFilters = Object.keys(raw).some((k) => k !== 'page');
  return {
    title: 'فروشگاه شال و روسری',
    description: 'خرید پارچه متری، طاقه‌ای و نمونه از لوما — با مشخصات فنی شفاف و وضعیت موجودی روشن.',
    alternates: { canonical: '/shop' },
    // Filtered/search result pages must not compete with the canonical shop URL.
    robots: hasFilters ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const { filters, params } = parseShopParams(raw);
  const db = await getDb();
  const selectedType = params.category ? await getCategoryBySlug(db, params.category) : null;
  const categoryId = selectedType?.id ?? null;
  const [result, facets] = await Promise.all([
    listProducts(db, { ...filters, categoryId }),
    getFacetValues(db, categoryId),
  ]);

  return (
    <ShopSection
      title="فروشگاه شال و روسری"
      subtitle="فیلترها فقط ویژگی‌های واقعی کالا را نشان می‌دهند. وضعیت موجودی هر کالا از موجودی تأییدشده انبار یا مسیر تأیید تأمین‌کننده مشتق می‌شود."
      items={result.items}
      total={result.total}
      page={result.page}
      pageSize={result.pageSize}
      action="/shop"
      params={params}
      facets={facets}
      pdfHref="/api/catalog/pdf"
    />
  );
}
