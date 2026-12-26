import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

/** Robots: public catalog is crawlable; account/admin/checkout areas are not. */
export default function robots(): MetadataRoute.Robots {
  const base = SITE.url.replace(/\/$/, '');
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/account', '/cart', '/checkout', '/api/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
