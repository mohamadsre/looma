import Link from 'next/link';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';
import type { CatalogProduct } from '@/modules/catalog/service';
import { cn } from '@/lib/cn';
import { DownloadIcon } from '@/components/ui/icons';
import { ProductCard } from './product-card';
import { ShopFilters, type ShopFilterParams } from './shop-filters';

type ShopSectionProps = {
  items: CatalogProduct[];
  total: number;
  page: number;
  pageSize: number;
  action: string;
  params: ShopFilterParams & { page?: string };
  facets: { compositions: string[]; colors: string[]; patterns: string[] };
  title: string;
  subtitle?: string;
  pdfHref?: string;
};

function pageHref(action: string, params: ShopFilterParams, page: number): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) sp.set(k, v);
  }
  sp.set('page', String(page));
  return `${action}?${sp.toString()}`;
}

export function ShopSection({ items, total, page, pageSize, action, params, facets, title, subtitle, pdfHref }: ShopSectionProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <Container className="py-10 lg:py-14">
      <Heading as="h1">{title}</Heading>
      {subtitle && (
        <Text tone="muted" className="mt-3 max-w-3xl">
          {subtitle}
        </Text>
      )}
      <p className="mt-4 text-sm font-bold text-stone">
        {total.toLocaleString('fa-IR')} کالا یافت شد
      </p>
      {pdfHref && (
        <div className="mt-4">
          <a href={pdfHref} download className="inline-flex items-center gap-2 rounded-lg border border-cypress/40 bg-white px-4 py-2 text-sm font-bold text-cypress transition-colors hover:border-gold hover:bg-ivory">
            <DownloadIcon className="h-4 w-4" />
            دانلود کاتالوگ پارچه (PDF)
          </a>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside aria-label="فیلترهای کاتالوگ" className="lg:sticky lg:top-40 lg:self-start">
          <ShopFilters action={action} params={params} facets={facets} />
        </aside>

        <section aria-label="نتایج">
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-hairline bg-white p-10 text-center">
              <Heading as="h3">کالایی با این فیلترها پیدا نشد</Heading>
              <Text tone="muted" className="mt-3">
                فیلترها را کمتر کنید یا عبارت جستجو را تغییر دهید.
              </Text>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav aria-label="صفحه‌بندی" className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={pageHref(action, params, p)}
                  aria-current={p === page ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-10 min-w-10 items-center justify-center rounded-lg border px-2 text-sm font-bold transition-colors',
                    p === page
                      ? 'border-cypress bg-cypress text-ivory'
                      : 'border-hairline bg-white text-cypress hover:border-gold',
                  )}
                >
                  {p.toLocaleString('fa-IR')}
                </Link>
              ))}
            </nav>
          )}
        </section>
      </div>
    </Container>
  );
}
