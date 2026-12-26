# Phase F — Admin Management, Fabric Compare, Width Filter, Real PDF (Delivery)

Date: 2026-12-26 · Branch: `arena/363ca24b-looma` (PR #3, not merged) · Builds on Step E (`1915b03`)

Owner decisions for this batch: `admin_first`, `real_pdf`, `cart_sample` (sample purchase stays in cart), channels provided via environment (no values supplied yet — nothing fabricated).

## What shipped

### 1. Admin product / price / lot management (`/admin/products`)
- Product list with search/category/status filters; product edit page: specs (composition, width, GSM, weight, weave, color, pattern, application, brand, supply source, status, MOQ, selling units, sample/featured flags, care).
- **Price-tier editor**: replace-all per product (audience × unit × minQty × price, up to 40 rows, server-validated with Zod). Public PDP tier tables update immediately.
- **Lot management + QC gate**: create lots (received qty, purchase cost, initial QC status); QC pass/fail actions. Passing QC activates verified physical inventory; pending lots never affect storefront availability.
- **Per-customer prices**: from the admin customer detail — set/update/delete an authorized price per customer+product+unit. Applied server-side before audience tiers (`resolveUnitPrice` unchanged).

### 2. Fabric width filter (end-to-end)
- `widthCm` facets on `/shop`, `?width=` URL param, filter select in the shop sidebar.

### 3. Fabric compare (max 3)
- Compare toggle on product cards and PDP, floating tray, `/compare` spec table (availability, composition, width, GSM, weave, color, pattern, application, supply source, retail-from price, buy actions). Persisted in localStorage.

### 4. Real PDF generation (server-side, pdf-lib)
- `GET /api/catalog/pdf/[slug]` — single-product technical spec sheet (A4, RTL Persian shaping with Vazirmatn + arabic-reshaper): specs table, honest availability wording, full price-tier table, demo marker when flagged.
- `GET /api/catalog/pdf?category=<slug>` — catalogue PDF with cover page (date, item count, how-to-read guide, optional env-configured sales contacts) and one spec page per product; repeated table headers on overflow.
- Buttons: «دانلود مشخصات فنی (PDF)» on PDP; «دانلود کاتالوگ پارچه (PDF)» on `/shop` and category pages.
- Stock honesty preserved in PDF: supplier-unconfirmed stock is worded «در انتظار تأیید تأمین‌کننده», never as warehouse stock; quantities shown only for QC-passed physical inventory.

### 5. Sales channels (env-configured, honest placeholders)
- Footer Instagram/WhatsApp icons link out only when `NEXT_PUBLIC_INSTAGRAM_URL` / `NEXT_PUBLIC_WHATSAPP_NUMBER` are set; otherwise the existing «به‌زودی» placeholders remain. PDF cover prints contact lines only when configured. No numbers or handles were invented.

## Verification (all on a freshly seeded DB, production build)
- Gates: `typecheck` PASS · `lint` 0 warnings · unit tests 10/10 · `next build` PASS (both PDF routes present).
- Browser E2E (`/tmp/shot/e2e-f.mjs` pattern, puppeteer): **28/28 PASS**, including:
  - admin spec edit persists (color marker visible on PDP/compare),
  - tier replace 485,000 → 486,000 reflected on PDP,
  - new lot on a `supplier_confirmation` product stays unavailable in pending QC and becomes available only after QC pass,
  - per-customer price 111,222 applies in cart server-side (24 × 111,222 = ۲٬۶۶۹٬۳۲۸; tier-only would be ۹٬۴۸۰٬۰۰۰),
  - width filter ?width=90 / ?width=75 partition results correctly,
  - compare: add 2 fabrics → tray → `/compare` table,
  - PDF endpoints: 200 + `%PDF` magic + sane sizes; unknown slug → 404; rendered pages visually QA'd (Persian shaping, tier table, availability wording).
- Screenshots: `docs/phase-f-screenshots/` (admin list/detail, PDP, width-filtered shop, compare).

## Known notes
- The PDP purchase panel gates the buy button by public tier minimums (pre-existing design). A per-customer price therefore takes effect at tier-eligible quantities; below the first tier minimum the panel still shows «قیمت ثبت نشده است» even if an override exists. Follow-up candidate: pass a server-computed override hint to the panel.
- Preview DB contains E2E mutations (demo only). Reset anytime with `npm run db:setup`.
- Payments/SMS remain disabled; shipping tariffs remain placeholders (unchanged from earlier phases).
