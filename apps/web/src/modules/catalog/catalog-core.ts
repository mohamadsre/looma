import type { productMedia, productVariants } from '@/db/schema';

/**
 * Pure, client-safe catalog helpers (no DB/crypto imports) shared by the
 * PDP interactive wrapper, the server catalog service and unit tests.
 */

export type CatalogMediaRow = typeof productMedia.$inferSelect;
export type CatalogVariantRow = typeof productVariants.$inferSelect;

/** Media shown in the gallery for a variant: its own media first, then shared product media. */
export function mediaForVariant(media: CatalogMediaRow[], variantId: string | null): CatalogMediaRow[] {
  const byOrder = (a: CatalogMediaRow, b: CatalogMediaRow) => a.sortOrder - b.sortOrder;
  const shared = media.filter((m) => m.variantId == null).sort(byOrder);
  if (!variantId) return shared;
  const own = media.filter((m) => m.variantId === variantId).sort(byOrder);
  return [...own, ...shared];
}

/**
 * Catalog cover image resolution chain (honest fallbacks only):
 * variant hero → first variant image → shared hero → first shared image → null.
 */
export function resolveCatalogHero(
  media: CatalogMediaRow[],
  variantId: string | null,
): CatalogMediaRow | null {
  const images = media.filter((m) => m.kind === 'image');
  const byOrder = (a: CatalogMediaRow, b: CatalogMediaRow) => a.sortOrder - b.sortOrder;
  if (variantId) {
    const variantHero = images.find((m) => m.variantId === variantId && m.isCatalogHero);
    if (variantHero) return variantHero;
    const variantFirst = images.filter((m) => m.variantId === variantId).sort(byOrder)[0];
    if (variantFirst) return variantFirst;
  }
  const sharedHero = images.find((m) => m.variantId == null && m.isCatalogHero);
  if (sharedHero) return sharedHero;
  return images.filter((m) => m.variantId == null).sort(byOrder)[0] ?? null;
}

export type CatalogCompleteness = { complete: boolean; missingFa: string[] };

/** A catalog is publishable only with a resolvable cover image and core specs. */
export function catalogCompleteness(input: {
  composition: string | null;
  widthCm: number | null;
  hero: CatalogMediaRow | null;
}): CatalogCompleteness {
  const missingFa: string[] = [];
  if (!input.hero) missingFa.push('تصویر اصلی کاتالوگ');
  if (!input.composition?.trim()) missingFa.push('ترکیب الیاف');
  if (input.widthCm == null) missingFa.push('عرض پارچه');
  return { complete: missingFa.length === 0, missingFa };
}

/** ASCII-safe color token for filenames: variant SKU suffix → latin colorCode → ALL. */
export function catalogColorToken(variant: Pick<CatalogVariantRow, 'skuSuffix' | 'colorCode'> | null): string {
  const clean = (v: string | null | undefined) =>
    (v ?? '').replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').toUpperCase();
  // Hex colorCodes (#E8DFC8) make meaningless filename tokens — only accept
  // purely alphabetic color codes (GREEN, OLIVE, …) as the color token.
  const codeToken = clean(variant?.colorCode);
  return clean(variant?.skuSuffix) || (/^[A-Z]+$/.test(codeToken) ? codeToken : '') || 'ALL';
}

export function catalogFileName(sku: string, variant: Pick<CatalogVariantRow, 'skuSuffix' | 'colorCode'> | null): string {
  const safeSku = sku.replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'PRODUCT';
  return `LOOMA-${safeSku}-${catalogColorToken(variant)}.pdf`;
}
