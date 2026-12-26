import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import type { CatalogProduct } from '@/modules/catalog/service';
import { formatToman } from '@/lib/format';
import { AvailabilityBadge } from './availability-badge';
import { CompareToggle } from './compare-toggle';

export function ProductCard({ product }: { product: CatalogProduct }) {
  const image = product.media.find((m) => m.kind === 'image') ?? product.media[0];
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-hairline bg-white transition-shadow hover:shadow-md">
      <Link href={`/products/${product.slug}`} className="relative block" aria-label={product.nameFa}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image?.url ?? '/brand/pattern/LOOMA_Pattern_Weave_Full_v1.0.svg'}
          alt={image?.altFa ?? ''}
          loading="lazy"
          className="h-44 w-full object-cover"
        />
        <span className="absolute start-3 top-3 flex flex-col items-start gap-1.5">
          {product.supplySourceType === 'looma_exclusive' && <Badge tone="success">تولید اختصاصی LOOMA</Badge>}
          {product.isDemo && <Badge tone="demo">نمایشی</Badge>}
          {product.sampleAvailable && <Badge tone="neutral">نمونه دارد</Badge>}
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono ltr-id text-xs text-stone">{product.sku}</span>
          <AvailabilityBadge availability={product.availability} />
        </div>
        <Link href={`/products/${product.slug}`} className="font-extrabold leading-7 text-charcoal hover:text-cypress">
          {product.nameFa}
        </Link>
        {product.categoryNameFa && <p className="text-sm text-stone">{product.categoryNameFa}</p>}
        <div className="mt-auto pt-2">
          {product.retailFromToman != null ? (
            <p className="text-[15px] text-stone">
              از <span className="text-lg font-extrabold text-cypress">{formatToman(product.retailFromToman)}</span>
            </p>
          ) : (
            <p className="text-sm text-stone">قیمت ثبت نشده است</p>
          )}
          <div className="mt-3">
            <CompareToggle product={{ id: product.id, slug: product.slug, nameFa: product.nameFa }} />
          </div>
        </div>
      </div>
    </article>
  );
}
