import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { generateProductCatalogPdf } from '@/lib/pdf/catalog-pdf';
import { getProductCatalog } from '@/modules/catalog/catalog';
import { INSTAGRAM_URL, SITE, WHATSAPP_NUMBER } from '@/lib/site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function faError(message: string, status: number) {
  return new NextResponse(message, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/**
 * Per-product digital catalog PDF (Phase I). Query params:
 * - ?variant=<variantId>  selected colorway (default: first active variant)
 * - ?inline=1             view in browser instead of download
 * - ?refresh=1            bypass ETag revalidation (admin "rebuild")
 *
 * The catalog is a presentation snapshot (specs + images + QR), generated
 * at request time from live DB data and stamped with its generation time.
 * It intentionally contains no prices or stock: selling happens on the
 * PDP with live values.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = new URL(request.url);
  const variantId = url.searchParams.get('variant') || null;
  const inline = url.searchParams.get('inline') === '1';
  const refresh = url.searchParams.get('refresh') === '1';

  const db = await getDb();
  // The ETag is content-addressed (see catalogCacheKey); the site/contact
  // signature is part of the content (QR target, footer links) so a config
  // change invalidates cached PDFs too.
  const siteSignature = `${SITE.url}|${WHATSAPP_NUMBER ?? ''}|${INSTAGRAM_URL ?? ''}`;
  const data = await getProductCatalog(db, decodeURIComponent(slug), variantId, siteSignature);
  if (!data || !data.product.catalogEnabled) {
    return faError('کاتالوگ این کالا یافت نشد.', 404);
  }
  if (data.variantRequestedInvalid) {
    return faError('رنگ انتخاب‌شده برای این کالا یافت نشد.', 404);
  }
  if (!data.completeness.complete) {
    return faError('کاتالوگ این کالا هنوز کامل نشده است.', 404);
  }

  const etag = `"${data.cacheKey}"`;
  // Precise invalidation: gating (enabled/complete/valid variant) runs BEFORE
  // the ETag check above, and responses use max-age=0 + must-revalidate, so
  // a cached copy is only ever reused after revalidation against the current
  // content hash — stale content is never served after a product edit.
  if (!refresh && request.headers.get('if-none-match') === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: { ETag: etag, 'Cache-Control': 'public, max-age=0, must-revalidate' },
    });
  }

  const generatedAt = new Date();
  const bytes = await generateProductCatalogPdf({
    product: data.product,
    categoryNameFa: data.categoryNameFa,
    variant: data.variant ? { nameFa: data.variant.nameFa, colorCode: data.variant.colorCode } : null,
    hero: data.hero ? { url: data.hero.url, altFa: data.hero.altFa } : null,
    galleryImages: data.galleryMedia
      .filter((m) => m.kind === 'image' || m.kind === 'macro')
      .map((m) => ({ url: m.url, altFa: m.altFa })),
    contact: { whatsappNumber: WHATSAPP_NUMBER, instagram: INSTAGRAM_URL },
    generatedAt,
  });

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${data.fileName}"`,
      'Cache-Control': 'public, max-age=0, must-revalidate',
      ETag: etag,
      'X-Catalog-Generated-At': generatedAt.toISOString(),
    },
  });
}
