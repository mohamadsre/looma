import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { priceTiers } from '@/db/schema';
import { getProductBySlug } from '@/modules/catalog/service';
import { generateProductSpecPdf } from '@/lib/pdf/catalog-pdf';
import { getSellableForProduct } from '@/modules/inventory/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Downloadable technical spec sheet (PDF) for a single active product. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const db = await getDb();
  const detail = await getProductBySlug(db, decodeURIComponent(slug));
  if (!detail || detail.product.status !== 'active') {
    return new NextResponse('محصول یافت نشد.', { status: 404 });
  }
  const tiers = await db
    .select()
    .from(priceTiers)
    .where(eq(priceTiers.productId, detail.product.id));
  const sellable = await getSellableForProduct(db, detail.product.id);
  const bytes = await generateProductSpecPdf(detail.product, tiers, sellable);
  const safeSku = detail.product.sku.replace(/[^\w.-]+/g, '-') || 'product';
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="looma-${safeSku}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
