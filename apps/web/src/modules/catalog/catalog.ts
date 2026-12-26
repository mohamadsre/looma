import { createHash } from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import type { Db } from '@/db/client';
import { categories, productMedia, products, productVariants } from '@/db/schema';

import {
  catalogCompleteness,
  catalogFileName,
  mediaForVariant,
  resolveCatalogHero,
  type CatalogCompleteness,
  type CatalogMediaRow,
  type CatalogVariantRow,
} from './catalog-core';

export {
  catalogCompleteness,
  catalogFileName,
  mediaForVariant,
  resolveCatalogHero,
  type CatalogCompleteness,
  type CatalogMediaRow,
  type CatalogVariantRow,
};

/**
 * Per-product digital catalog (Phase I): data resolution shared by the PDP
 * preview section and the PDF route. Prices/stock are intentionally NOT
 * part of the catalog (owner decision): the catalog is the product
 * presentation layer; selling happens on the PDP itself.
 */

export type CatalogProductRow = typeof products.$inferSelect;

/** Bump when the PDF/HTML catalog layout changes (cache invalidation). */
export const CATALOG_TEMPLATE_VERSION = 'catalog-v1';

/** Fields of the product row that the catalog (preview + PDF) renders. */
export type CatalogContentProduct = Pick<
  CatalogProductRow,
  | 'sku'
  | 'slug'
  | 'nameFa'
  | 'brandName'
  | 'supplySourceType'
  | 'composition'
  | 'widthCm'
  | 'gsm'
  | 'weightGrams'
  | 'weaveType'
  | 'colorFa'
  | 'colorCode'
  | 'pattern'
  | 'texture'
  | 'applicationFa'
  | 'originCountry'
  | 'sellingUnits'
  | 'careInstructionsFa'
  | 'techSpecs'
>;

/** Stable signature of the free-form techSpecs JSON (mirrors techSpecRows). */
function techSpecsSignature(raw: unknown): string {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return '';
  return Object.entries(raw as Record<string, unknown>)
    .filter(([, v]) => typeof v === 'string' || typeof v === 'number')
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${String(v)}`)
    .join(';');
}

/**
 * ETag/cache key for the catalog of one product+variant — CONTENT-ADDRESSED
 * (single source of truth): the key is a hash of every input the catalog
 * actually renders (product fields, collection/category name, the resolved
 * variant's name/code/suffix, media incl. hero flags and variant assignment,
 * template/version, and the site/contact signature used for the QR/link and
 * footer). It therefore changes IF AND ONLY IF the catalog content changes,
 * regardless of which code path performed the edit — no reliance on
 * timestamp-bumping discipline in mutation paths. Prices/stock/MOQ are
 * excluded on purpose: the catalog carries no sales section.
 */
export function catalogCacheKey(input: {
  product: CatalogContentProduct;
  categoryNameFa: string | null;
  variant: Pick<CatalogVariantRow, 'id' | 'nameFa' | 'colorCode' | 'skuSuffix'> | null;
  catalogTemplate: string;
  media: Pick<CatalogMediaRow, 'id' | 'kind' | 'url' | 'variantId' | 'isCatalogHero' | 'sortOrder'>[];
  /** SITE.url + contact channels: changes the QR target, links and footer. */
  siteSignature?: string;
}): string {
  const mediaSig = [...input.media]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((m) => `${m.id}|${m.kind}|${m.url}|${m.variantId ?? ''}|${m.isCatalogHero ? 1 : 0}|${m.sortOrder}`)
    .join(';');
  const p = input.product;
  const unitsSig = Array.isArray(p.sellingUnits)
    ? p.sellingUnits.filter((u): u is string => typeof u === 'string').join(',')
    : '';
  const v = input.variant;
  const raw = [
    CATALOG_TEMPLATE_VERSION,
    input.catalogTemplate,
    input.siteSignature ?? '',
    p.sku,
    p.slug,
    p.nameFa ?? '',
    p.brandName ?? '',
    p.supplySourceType ?? '',
    p.composition ?? '',
    String(p.widthCm ?? ''),
    String(p.gsm ?? ''),
    String(p.weightGrams ?? ''),
    p.weaveType ?? '',
    p.colorFa ?? '',
    p.colorCode ?? '',
    p.pattern ?? '',
    p.texture ?? '',
    p.applicationFa ?? '',
    p.originCountry ?? '',
    p.careInstructionsFa ?? '',
    unitsSig,
    techSpecsSignature(p.techSpecs),
    input.categoryNameFa ?? '',
    v ? `${v.id}|${v.nameFa}|${v.colorCode ?? ''}|${v.skuSuffix ?? ''}` : '',
    mediaSig,
  ].join('::');
  return createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

export type ProductCatalogData = {
  product: CatalogProductRow;
  categoryNameFa: string | null;
  variants: CatalogVariantRow[];
  /** Resolved variant (requested if valid, else first active, else null). */
  variant: CatalogVariantRow | null;
  variantRequestedInvalid: boolean;
  media: CatalogMediaRow[];
  /** Gallery media for the resolved variant (own first, then shared). */
  galleryMedia: CatalogMediaRow[];
  hero: CatalogMediaRow | null;
  completeness: CatalogCompleteness;
  cacheKey: string;
  fileName: string;
};

/**
 * Load the catalog bundle for a product slug. Returns null when the product
 * does not exist or is not active. `catalogEnabled` is reported on the
 * product row; callers decide visibility (PDP hides, PDF route 404s).
 */
export async function getProductCatalog(
  db: Db,
  slug: string,
  variantId?: string | null,
  siteSignature?: string,
): Promise<ProductCatalogData | null> {
  const [product] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  if (!product || product.status !== 'active') return null;

  const [variantRows, mediaRows, categoryRows] = await Promise.all([
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, product.id))
      .orderBy(asc(productVariants.sortOrder)),
    db
      .select()
      .from(productMedia)
      .where(eq(productMedia.productId, product.id))
      .orderBy(asc(productMedia.sortOrder)),
    product.categoryId
      ? db.select().from(categories).where(eq(categories.id, product.categoryId)).limit(1)
      : Promise.resolve([]),
  ]);

  const activeVariants = variantRows.filter((v) => v.isActive);
  let variant: CatalogVariantRow | null = null;
  let variantRequestedInvalid = false;
  if (variantId) {
    variant = activeVariants.find((v) => v.id === variantId) ?? null;
    variantRequestedInvalid = variant == null;
  }
  variant ??= activeVariants[0] ?? null;

  const hero = resolveCatalogHero(mediaRows, variant?.id ?? null);
  return {
    product,
    categoryNameFa: categoryRows[0]?.nameFa ?? null,
    variants: activeVariants,
    variant,
    variantRequestedInvalid,
    media: mediaRows,
    galleryMedia: mediaForVariant(mediaRows, variant?.id ?? null),
    hero,
    completeness: catalogCompleteness({ composition: product.composition, widthCm: product.widthCm, hero }),
    cacheKey: catalogCacheKey({
      product,
      categoryNameFa: categoryRows[0]?.nameFa ?? null,
      variant,
      catalogTemplate: product.catalogTemplate,
      media: mediaRows,
      siteSignature,
    }),
    fileName: catalogFileName(product.sku, variant),
  };
}
