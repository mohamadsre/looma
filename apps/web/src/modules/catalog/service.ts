import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { Db } from '@/db/client';
import {
  categories,
  priceTiers,
  productMedia,
  products,
  productVariants,
} from '@/db/schema';
import {
  getAvailabilityMap,
  getPassedLots,
  type DerivedAvailability,
} from '@/modules/inventory/service';
import { startingPriceToman } from '@/modules/pricing/service';
import type { SellingUnit } from './types';

export type CatalogProduct = typeof products.$inferSelect & {
  categoryNameFa: string | null;
  categorySlug: string | null;
  availability: DerivedAvailability;
  /** Lowest configured retail price (any unit), null when unpriced. */
  retailFromToman: number | null;
  media: (typeof productMedia.$inferSelect)[];
};

export type CatalogFilters = {
  query?: string;
  categoryId?: string | null;
  composition?: string | null;
  widthCm?: number | null;
  colorFa?: string | null;
  /** Matches product colorFa OR any active variant name (color facet). */
  colorName?: string | null;
  /** قواره / ابعاد (free-text facet, e.g. «۹۰×۹۰»). */
  sizeFa?: string | null;
  /** فصل استفاده. */
  seasonFa?: string | null;
  pattern?: string | null;
  availability?: string | null;
  sampleOnly?: boolean;
  unit?: SellingUnit | null;
  minPriceToman?: number | null;
  maxPriceToman?: number | null;
  sort?: 'newest' | 'priceAsc' | 'priceDesc' | 'nameFa';
  page?: number;
  pageSize?: number;
};

const PAGE_SIZE = 24;

export async function getCategories(db: Db) {
  return db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.nameFa));
}

export function groupCategories<T extends { id: string; parentId: string | null }>(all: T[]) {
  const byParent = new Map<string | null, T[]>();
  for (const c of all) {
    const arr = byParent.get(c.parentId) ?? [];
    arr.push(c);
    byParent.set(c.parentId, arr);
  }
  return byParent;
}

/** Category + all descendants (for listing a parent shows children too). */
export function descendantIds(all: { id: string; parentId: string | null }[], rootId: string): string[] {
  const byParent = groupCategories(all);
  const out: string[] = [rootId];
  const queue = [rootId];
  while (queue.length) {
    const current = queue.shift() as string;
    for (const child of byParent.get(current) ?? []) {
      out.push(child.id);
      queue.push(child.id);
    }
  }
  return out;
}

export async function getCategoryBySlug(db: Db, slug: string) {
  const [row] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return row ?? null;
}

/** All categories regardless of active flag (admin + visibility checks). */
export async function getAllCategories(db: Db) {
  return db
    .select()
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.nameFa));
}

type CategoryLike = { id: string; parentId: string | null; isActive?: boolean | null };

/**
 * Storefront visibility: a category is visible only when it AND every
 * ancestor are active. Deactivating a parent therefore hides its whole
 * subtree from shop pages/menus without touching product/order data.
 */
export function categoryChainIsActive(
  all: CategoryLike[],
  category: CategoryLike,
): boolean {
  const byId = new Map(all.map((c) => [c.id, c]));
  let current: CategoryLike | undefined = category;
  const seen = new Set<string>();
  while (current) {
    if (seen.has(current.id)) return false; // corrupted cycle — fail closed
    seen.add(current.id);
    if (current.isActive === false) return false;
    // Missing parent row ends the chain (treated as root); parent links are
    // validated on every admin write, so this is only a defensive fallback.
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return true;
}

/**
 * Main-menu category links: active ROOT categories flagged showInMenu,
 * in display order (same sortOrder source as shop pages).
 */
export async function getMenuCategories(db: Db) {
  const active = await getCategories(db);
  return active.filter((c) => c.parentId === null && c.showInMenu);
}

async function enrich(db: Db, rows: (typeof products.$inferSelect)[]): Promise<CatalogProduct[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const cats: (typeof categories.$inferSelect)[] = await db.select().from(categories);
  const media: (typeof productMedia.$inferSelect)[] = await db
    .select()
    .from(productMedia)
    .where(inArray(productMedia.productId, ids));
  const tiers: (typeof priceTiers.$inferSelect)[] = await db
    .select()
    .from(priceTiers)
    .where(and(inArray(priceTiers.productId, ids), eq(priceTiers.audience, 'retail')));
  const availability = await getAvailabilityMap(db, ids);
  const catById = new Map(cats.map((c) => [c.id, c]));
  return rows.map((p) => ({
    ...p,
    categoryNameFa: p.categoryId ? (catById.get(p.categoryId)?.nameFa ?? null) : null,
    categorySlug: p.categoryId ? (catById.get(p.categoryId)?.slug ?? null) : null,
    availability: availability.get(p.id) ?? {
      status: 'unavailable' as const,
      physicalQty: null,
      explanationKey: 'unavailable' as const,
    },
    retailFromToman: startingPriceToman(tiers.filter((t) => t.productId === p.id)),
    media: media
      .filter((m) => m.productId === p.id)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  }));
}

export async function listProducts(
  db: Db,
  filters: CatalogFilters,
): Promise<{ items: CatalogProduct[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? PAGE_SIZE;

  const conditions = [eq(products.status, 'active')];
  if (filters.categoryId) {
    const all = await getCategories(db);
    conditions.push(inArray(products.categoryId, descendantIds(all, filters.categoryId)));
  }
  if (filters.query) {
    const q = `%${filters.query}%`;
    conditions.push(
      sql`(${products.nameFa} ILIKE ${q} OR ${products.nameEn} ILIKE ${q} OR ${products.sku} ILIKE ${q} OR ${products.composition} ILIKE ${q})`,
    );
  }
  if (filters.composition) conditions.push(eq(products.composition, filters.composition));
  if (filters.widthCm != null) conditions.push(eq(products.widthCm, filters.widthCm));
  if (filters.colorFa) conditions.push(eq(products.colorFa, filters.colorFa));
  if (filters.colorName) {
    conditions.push(
      sql`(${products.colorFa} = ${filters.colorName} OR EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = ${products.id} AND pv.is_active = true AND pv.name_fa = ${filters.colorName}))`,
    );
  }
  if (filters.sizeFa) conditions.push(eq(products.sizeFa, filters.sizeFa));
  if (filters.seasonFa) conditions.push(eq(products.seasonFa, filters.seasonFa));
  if (filters.pattern) conditions.push(eq(products.pattern, filters.pattern));
  if (filters.sampleOnly) conditions.push(eq(products.sampleAvailable, true));
  if (filters.unit) {
    conditions.push(sql`${products.sellingUnits} @> ${JSON.stringify([filters.unit])}::jsonb`);
  }

  const rows = await db.select().from(products).where(and(...conditions));
  let items = await enrich(db, rows);

  if (filters.availability) {
    items = items.filter((p) => p.availability.status === filters.availability);
  }
  if (filters.minPriceToman != null) {
    items = items.filter((p) => p.retailFromToman != null && p.retailFromToman >= (filters.minPriceToman as number));
  }
  if (filters.maxPriceToman != null) {
    items = items.filter((p) => p.retailFromToman != null && p.retailFromToman <= (filters.maxPriceToman as number));
  }

  switch (filters.sort) {
    case 'priceAsc':
      items.sort((a, b) => (a.retailFromToman ?? Infinity) - (b.retailFromToman ?? Infinity));
      break;
    case 'priceDesc':
      items.sort((a, b) => (b.retailFromToman ?? -1) - (a.retailFromToman ?? -1));
      break;
    case 'nameFa':
      items.sort((a, b) => a.nameFa.localeCompare(b.nameFa, 'fa'));
      break;
    default:
      items.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }

  const total = items.length;
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total, page, pageSize };
}

/** Retail-from price buckets for the shop price-range filter (bounds in Toman). */
export type PriceBucket = { key: string; label: string; min: number; max: number | null };
export const PRICE_BUCKETS: PriceBucket[] = [
  { key: 'lt500k', label: 'کمتر از ۵۰۰ هزار تومان', min: 0, max: 500000 },
  { key: '500k1m', label: '۵۰۰ هزار تا ۱ میلیون تومان', min: 500000, max: 1000000 },
  { key: '1m2m', label: '۱ تا ۲ میلیون تومان', min: 1000000, max: 2000000 },
  { key: 'gt2m', label: 'بیش از ۲ میلیون تومان', min: 2000000, max: null },
];

/**
 * Distinct facet values present in active products — optionally scoped to a
 * category subtree. Empty facets (no products) are returned empty so the UI
 * can hide them (MVP Phase 3: filters fed by real DB values only).
 */
export async function getFacetValues(db: Db, categoryId?: string | null) {
  const conditions = [eq(products.status, 'active')];
  if (categoryId) {
    const all = await getCategories(db);
    conditions.push(inArray(products.categoryId, descendantIds(all, categoryId)));
  }
  const rows = await db
    .select({
      id: products.id,
      categoryId: products.categoryId,
      composition: products.composition,
      colorFa: products.colorFa,
      pattern: products.pattern,
      weaveType: products.weaveType,
      widthCm: products.widthCm,
      sizeFa: products.sizeFa,
      seasonFa: products.seasonFa,
    })
    .from(products)
    .where(and(...conditions));
  const ids = rows.map((r) => r.id);
  const variantRows = ids.length
    ? await db
        .select({ nameFa: productVariants.nameFa })
        .from(productVariants)
        .where(and(inArray(productVariants.productId, ids), eq(productVariants.isActive, true)))
    : [];
  const tierRows = ids.length
    ? await db
        .select()
        .from(priceTiers)
        .where(and(inArray(priceTiers.productId, ids), eq(priceTiers.audience, 'retail')))
    : [];
  const retailFromById = new Map<string, number | null>(
    ids.map((id) => [id, startingPriceToman(tierRows.filter((t) => t.productId === id))]),
  );
  const priceBuckets = PRICE_BUCKETS.filter((b) =>
    rows.some((r) => {
      const from = retailFromById.get(r.id);
      return from != null && from >= b.min && (b.max == null || from < b.max);
    }),
  );
  const allCats = await getCategories(db);
  const catById = new Map(allCats.map((c) => [c.id, c]));
  const seenCats = new Set<string | null>();
  const productTypes: { slug: string; nameFa: string }[] = [];
  for (const r of rows) {
    if (!r.categoryId || seenCats.has(r.categoryId)) continue;
    seenCats.add(r.categoryId);
    const cat = catById.get(r.categoryId);
    if (cat) productTypes.push({ slug: cat.slug, nameFa: cat.nameFa });
  }
  productTypes.sort((a, b) => a.nameFa.localeCompare(b.nameFa, 'fa'));
  const uniq = (vals: (string | null)[]) =>
    [...new Set(vals.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, 'fa'));
  return {
    compositions: uniq(rows.map((r) => r.composition)),
    colors: uniq([...rows.map((r) => r.colorFa), ...variantRows.map((v) => v.nameFa)]),
    patterns: uniq(rows.map((r) => r.pattern)),
    weaveTypes: uniq(rows.map((r) => r.weaveType)),
    widths: [...new Set(rows.map((r) => r.widthCm).filter((v): v is number => v != null))].sort((a, b) => a - b),
    sizes: uniq(rows.map((r) => r.sizeFa)),
    seasons: uniq(rows.map((r) => r.seasonFa)),
    priceBuckets,
    productTypes,
  };
}

export type ShopFacets = Awaited<ReturnType<typeof getFacetValues>>;

export async function getFeaturedProducts(db: Db, limit = 4) {
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.status, 'active'), eq(products.isFeatured, true)))
    .orderBy(desc(products.createdAt))
    .limit(limit);
  return enrich(db, rows);
}

export async function getLatestProducts(db: Db, limit = 4) {
  const rows = await db
    .select()
    .from(products)
    .where(eq(products.status, 'active'))
    .orderBy(desc(products.createdAt))
    .limit(limit);
  return enrich(db, rows);
}

export async function getProductBySlug(db: Db, slug: string) {
  const [product] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  if (!product) return null;
  const [enriched] = await enrich(db, [product]);
  const variants = await db
    .select()
    .from(productVariants)
    .where(eq(productVariants.productId, product.id))
    .orderBy(asc(productVariants.sortOrder));
  const passedLots = await getPassedLots(db, product.id);
  let related: CatalogProduct[] = [];
  if (product.categoryId) {
    const rows = await db
      .select()
      .from(products)
      .where(and(eq(products.status, 'active'), eq(products.categoryId, product.categoryId)))
      .limit(9);
    related = (await enrich(db, rows.filter((r) => r.id !== product.id))).slice(0, 4);
  }
  return { product: enriched, variants, passedLots, related };
}

/** LOOMA-exclusive collection (only products flagged looma_exclusive in DB). */
export async function listExclusiveProducts(db: Db, limit = 8) {
  const rows = await db
    .select({ product: products })
    .from(products)
    .where(and(eq(products.supplySourceType, 'looma_exclusive'), eq(products.status, 'active')))
    .orderBy(asc(products.sku))
    .limit(limit);
  return enrich(db, rows.map((r) => r.product));
}

/** Fetch active products by ids (compare page), preserving input order. */
export async function getProductsByIds(db: Db, ids: string[]) {
  const unique = [...new Set(ids)].slice(0, 8);
  if (unique.length === 0) return [];
  const rows = await db
    .select()
    .from(products)
    .where(and(inArray(products.id, unique), eq(products.status, 'active')));
  const enriched = await enrich(db, rows);
  const byId = new Map(enriched.map((r) => [r.id, r]));
  return unique.map((id) => byId.get(id)).filter((v): v is NonNullable<typeof v> => Boolean(v));
}
