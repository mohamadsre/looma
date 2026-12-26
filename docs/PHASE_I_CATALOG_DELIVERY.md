# Phase I — Per-Product Digital Catalog: Delivery Notes

**Branch:** `arena/363ca24b-looma` (PR #3, still open — not merged)
**Audit:** `docs/CATALOG_AUDIT.md` · **Screenshots:** `docs/phase-i-screenshots/`

## What was built

Exactly **one independent catalog per product** (never multi-product). The
catalog is variant-aware: picking a color on the PDP updates the gallery,
the purchase panel selection, the catalog preview and the PDF together
(single shared selection state in `product-interactive.tsx`).

- **PDP section** («کاتالوگ اختصاصی محصول | LOOMA», low on the page):
  in-site preview (hero image + thumbnails, color chips, spec grid, care
  notes, brand footer) with «دانلود کاتالوگ PDF» and «مشاهده نسخه کامل».
  Shown only when the product's catalog is enabled **and complete**.
- **PDF** (`GET /api/catalog/pdf/[slug]?variant=&inline=&refresh=`):
  cypress cover with white logo monogram, selected-color hero, title/SKU/
  collection/color chip, full specs, thumbnails, QR to the live product
  page, contact lines and a generation date/time stamp (Shamsi). File name
  `LOOMA-{SKU}-{COLOR}.pdf`. ETag-keyed caching (304 revalidation);
  disabled/incomplete/invalid-variant → Persian 404.
- **Owner decision — no sales section:** catalog & PDF carry **no price,
  stock or MOQ** (live values stay on the PDP purchase panel). The legacy
  small «دانلود مشخصات فنی» PDF link was replaced by this catalog.
- **Admin** («کاتالوگ محصول» section on the product page): enable/disable,
  template, completeness checklist with missing-item warnings, hero-image
  toggle and variant assignment per media row, media reordering,
  preview/download/rebuild links (per-variant when >1 variant),
  last catalog update time. Price editing stays in the pricing section.
- **Data:** migration `0004` — `product_media.variant_id` + `is_catalog_hero`,
  `products.catalog_enabled/catalog_template/catalog_updated_at`.
  Catalog reads the product as single source of truth (no duplicated data);
  cache key covers product/variant/media/template (prices excluded).

## Decisions applied (owner, this phase)

| Decision | Value | Effect |
|---|---|---|
| `variant_stock_price` | `hide_variant_sales` | No price/stock/MOQ anywhere in catalog/PDF |
| `jpg_output` | `defer_jpg` | PDF + online preview only; no JPG/WebP output |
| `category_pdf_fate` | `keep_both` | Existing multi-product category PDF untouched (still at `/api/catalog/pdf?category=…`) |

## Important bug found & fixed: PDF Persian text was mirrored

Visual QA (pixel comparison) revealed the shared `faVisual` shaping helper
reversed characters *inside* words on top of reversing word order, so every
Persian string in generated PDFs rendered mirrored — this affected the
**pre-existing category PDF since Phase F** as well (text-extraction checks
could not see it because extractors apply their own bidi reordering).
Fixed in `tokenVisual` (reverse segment/token order only; digit runs stay
logical; ZWNJ kept inside letter runs for correct shaping). Verified by
rendering A/B variants and pixel-IoU against the real generator output
(0.89 with the fixed pipeline vs 0.19 with the old one), plus 6 new
regression tests in `src/lib/pdf/catalog-pdf.test.ts`.

## Gates

- Typecheck PASS · Lint 0 errors · **Unit 56/56** (9 files, +12 catalog, +6 faVisual, +1 SSOT cache-key)
- Build PASS · **Browser E2E 30/30** (`/tmp/shot/e2e-i.mjs`): color switch
  syncs gallery+panel+catalog, per-variant PDF filenames, ETag 304,
  admin hero change invalidates cache, disable/re-enable gates, incomplete
  catalog hidden + 404, cart keeps variant, category PDF regression,
  mobile rendering. **SSOT E2E 12/12** (`/tmp/shot/e2e-j.mjs`): admin spec edit
  flows to preview + PDF ETag; stale ETag → 200; disable → 404 despite valid ETag.

## Single Source of Truth & precise cache invalidation (owner requirement, addendum)

All product information lives **once** in the primary tables and every channel renders from them at request time — no parallel catalog database or form:

| Data | Single source | Consumed by |
|---|---|---|
| Specs (composition, width, GSM, weave, pattern, texture, application, origin, brand, care, `techSpecs`, `sellingUnits`) | `products` row | PDP, catalog preview, PDF |
| Name / SKU / slug / supply source | `products` row | all channels (+ QR, filename derivation) |
| Colors | `product_variants` rows | gallery, purchase panel, preview, PDF color line/filename |
| Images (+ hero flag, variant assignment, order) | `product_media` rows | gallery, preview, PDF embeds |
| Collection | `products.brandName`, else `categories.nameFa` | preview + PDF cover |
| Price / stock / MOQ | pricing & inventory modules | PDP purchase panel only — never in catalog |

Catalog-only columns on `products` (`catalog_enabled`, `catalog_template`, `catalog_updated_at`) are presentation settings, never copies of product data.

Invalidation is **precise by construction**:

- The PDF ETag is a **content hash** of every rendered input (`catalogCacheKey`: product fields, category name, resolved variant name/code/suffix, media signature, template + version, site/contact signature). It changes **iff** catalog content changes, regardless of which mutation path made the edit — no reliance on timestamp-bumping discipline.
- Responses send `Cache-Control: public, max-age=0, must-revalidate`: cached copies revalidate before every reuse — unchanged → cheap 304, changed → 200 with fresh generation (incl. new timestamp stamp).
- Visibility gating (disabled / incomplete / invalid variant) runs **before** the ETag comparison, so a matching ETag can never resurrect a hidden catalog — 404 always wins.
- PDP and catalog preview are server-rendered per request (`force-dynamic`); nothing cached sits between the DB and the customer.
- Verified end-to-end (`e2e-j`, 12/12 + curl smoke): editing the composition in Admin immediately updates the PDP preview; the old PDF ETag revalidates to 200 (never a stale 304), the new one to 304; disabling returns 404 even with a valid ETag. Screenshot: `phase-i-screenshots/ssot-after-edit.png`.

## Notes / limitations

- PDF image embed supports JPG/PNG only (pdf-lib limitation): SVG/WebP
  heroes render an honest typographic placeholder in the PDF (preview on
  the PDP still shows them). Seed media are local SVGs, so sandbox PDFs
  exercise the placeholder path; production JPG/PNG media embed normally.
- Catalog PDF caching is precise (see SSOT addendum): `max-age=0,
  must-revalidate` + content-addressed ETag. A downloaded PDF file itself is
  of course a snapshot — re-downloading after an edit yields the new version.
- JPG/WebP catalog export deferred per owner decision.
