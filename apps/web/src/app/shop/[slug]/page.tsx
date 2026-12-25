import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db/client';
import { ShopSection } from '@/components/catalog/shop-section';
import { Badge } from '@/components/ui/badge';
import {
  getCategories,
  getCategoryBySlug,
  getFacetValues,
  groupCategories,
  listProducts,
} from '@/modules/catalog/service';
import { parseShopParams } from '../params';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const db = await getDb();
  const category = await getCategoryBySlug(db, slug);
  if (!category) return { title: 'دسته‌بندی' };
  return {
    title: category.seoTitleFa ?? `${category.nameFa} | لوما`,
    description: category.seoDescFa ?? category.descriptionFa ?? undefined,
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const raw = await searchParams;
  const db = await getDb();
  const category = await getCategoryBySlug(db, slug);
  if (!category) notFound();

  const { filters, params: queryParams } = parseShopParams(raw);
  const [result, facets, allCategories] = await Promise.all([
    listProducts(db, { ...filters, categoryId: category.id }),
    getFacetValues(db),
    getCategories(db),
  ]);
  const children = groupCategories(allCategories).get(category.id) ?? [];

  return (
    <>
      <div className="border-b border-hairline bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <nav aria-label="مسیر صفحه" className="mb-3 flex items-center gap-2 text-sm text-stone">
            <Link href="/shop" className="hover:text-cypress">
              فروشگاه
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-bold text-charcoal">{category.nameFa}</span>
          </nav>
          {children.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {children.map((child) => (
                <Link key={child.id} href={`/shop/${child.slug}`}>
                  <Badge tone="neutral">{child.nameFa}</Badge>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
      <ShopSection
        title={category.nameFa}
        subtitle={category.descriptionFa ?? undefined}
        items={result.items}
        total={result.total}
        page={result.page}
        pageSize={result.pageSize}
        action={`/shop/${category.slug}`}
        params={queryParams}
        facets={facets}
      />
    </>
  );
}
