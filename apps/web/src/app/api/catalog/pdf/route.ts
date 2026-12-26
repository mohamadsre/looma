import { NextResponse } from 'next/server';
import { inArray } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { priceTiers } from '@/db/schema';
import { getCategoryBySlug, listProducts } from '@/modules/catalog/service';
import { generateCatalogPdf, type PdfTierRow } from '@/lib/pdf/catalog-pdf';
import { getSellableMap } from '@/modules/inventory/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_CATALOG_ITEMS = 100;

/**
 * Downloadable fabric catalogue (PDF). Optional ?category=<slug> limits it
 * to that category tree. Only active products with real DB data are listed.
 */
export async function GET(request: Request) {
  const categorySlug = new URL(request.url).searchParams.get('category');
  const db = await getDb();

  let categoryId: string | null = null;
  let categoryNameFa: string | null = null;
  if (categorySlug) {
    const category = await getCategoryBySlug(db, categorySlug);
    if (!category) {
      return new NextResponse('دسته‌بندی یافت نشد.', { status: 404 });
    }
    categoryId = category.id;
    categoryNameFa = category.nameFa;
  }

  const { items } = await listProducts(db, {
    categoryId,
    page: 1,
    pageSize: MAX_CATALOG_ITEMS,
    sort: 'nameFa',
  });

  const ids = items.map((p) => p.id);
  const tierRows = ids.length
    ? await db.select().from(priceTiers).where(inArray(priceTiers.productId, ids))
    : [];
  const tiersByProduct = new Map<string, PdfTierRow[]>();
  for (const row of tierRows) {
    const list = tiersByProduct.get(row.productId) ?? [];
    list.push(row);
    tiersByProduct.set(row.productId, list);
  }

  const sellableMap = await getSellableMap(db, ids);
  const bytes = await generateCatalogPdf(
    items.map((product) => ({
      product,
      tiers: tiersByProduct.get(product.id) ?? [],
      sellable: sellableMap.get(product.id) ?? null,
    })),
    {
      categoryNameFa,
      contact: {
        whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || null,
        instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() || null,
      },
    },
  );

  const safeCategory = (categorySlug ?? '').replace(/[^\w-]+/g, '-');
  const filename = safeCategory ? `looma-catalog-${safeCategory}.pdf` : 'looma-catalog.pdf';
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
