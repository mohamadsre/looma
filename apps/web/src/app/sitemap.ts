import type { MetadataRoute } from 'next';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { articles, categories, products } from '@/db/schema';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

/**
 * Sitemap: static landings + DB categories/products/articles.
 * Filtered shop URLs are intentionally excluded (noindex, see shop page).
 * SITE.url comes from NEXT_PUBLIC_SITE_URL (placeholder until launch domain).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url.replace(/\/$/, '');
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/shop`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/looma-exclusive`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/wholesale`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/rules`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ];

  try {
    const db = await getDb();
    const [cats, prods, posts] = await Promise.all([
      db.select({ slug: categories.slug }).from(categories).where(eq(categories.isActive, true)),
      db
        .select({ slug: products.slug, updatedAt: products.updatedAt })
        .from(products)
        .where(eq(products.status, 'active'))
        .orderBy(desc(products.updatedAt)),
      db
        .select({ slug: articles.slug, publishedAt: articles.publishedAt })
        .from(articles)
        .where(eq(articles.status, 'published')),
    ]);

    return [
      ...staticRoutes,
      ...cats.map((c) => ({
        url: `${base}/shop/${c.slug}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      })),
      ...prods.map((p) => ({
        url: `${base}/products/${p.slug}`,
        lastModified: p.updatedAt ?? now,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      })),
      ...posts.map((a) => ({
        url: `${base}/blog/${a.slug}`,
        lastModified: a.publishedAt ?? now,
        changeFrequency: 'monthly' as const,
        priority: 0.5,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
