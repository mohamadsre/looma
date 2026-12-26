# LOOMA MVP Finalization — Delivery (Phases 1–10)

Branch: `arena/363ca24b-looma` · PR #3 remains OPEN (merge only with explicit owner approval).
Audit: `docs/MVP_AUDIT.md`. This delivery extends the existing monolith — no rewrite, no feature deletion.

## What shipped per phase

| Phase | Outcome |
|---|---|
| 1 — Audit | `docs/MVP_AUDIT.md` gap matrix (below). |
| 2 — Category tree | Single active root «شال و روسری» (`scarf-shawl`) with 4 active subcategories: شال، روسری، پارچه خام روسری، سایر محصولات مرتبط. Demo products remapped (401–408 → پارچه خام روسری، 409/410/413 → روسری، 412 → شال). Legacy categories deactivated, rows kept. Nav label «شال و روسری». |
| 3 — DB-driven filters | Category-subtree-scoped facets fed by real DB values; empty facets hidden. جنس پارچه / طرح / رنگ (product + variant names) / ابعاد و قواره / فصل استفاده / محدوده قیمت (presence buckets) / نوع محصول / موجودی. Min/max inputs removed. |
| 4 — Wholesale pricing | Retail + admin-editable wholesale tiers (existing pricing service, server-side only). Per-product `wholesaleEnabled` toggle in admin; when off, wholesale/professional audiences fall back to retail tiers (customer-specific price still wins). Example tier numbers in seed are demo-only, never launch defaults. |
| 5 — Selling units + step | Per-product `orderStep` (admin-editable, multiples hint). Enforced server-side in cart add/update and at order placement; sample unit always step 1. PDP panel mirrors with `step` attr + disabled submit. Piece label unified to «عدد». |
| 6 — Single cart/order | One cart, one order flow (retail + wholesale together). Orders snapshot `tierMinQty` per line; cart shows «پلهٔ قیمت عمده: از N … به بالا». Final price recomputed server-side at order placement (existing SSOT pricing). |
| 7 — PDP order | Images → code → color → specs (incl. قواره/فصل) → retail tier → wholesale tier (gated by toggle) → MOQ → stock → qty → add-to-cart → care/description → per-product catalog (last). |
| 8 — Catalog preserved | Per-product catalog + category PDF untouched by MVP fields (no orderStep/wholesaleEnabled/sizeFa/seasonFa in PDF builder — verified by grep). Purchase/pricing priority; catalog SSOT + ETag behavior unchanged (see regression below). |
| 9 — Essential pages | `/about`, `/contact` (conditional WhatsApp/Instagram from site config), `/rules` (payment, pricing/MOQ/step, stock, shipping/tracking, cancellation). Footer + nav + sitemap linked. Search, order tracking already operational. |
| 10 — Wording sweep | Footer «نسخه نمایشی — فازهای C تا E» replaced; stale demo service links replaced; SEO keywords + homepage heading + search placeholder aligned to شال و روسری. |

## Schema (migration 0005)

- `products`: `description_fa`, `size_fa`, `season_fa`, `order_step DEFAULT 1`, `wholesale_enabled DEFAULT true`
- `order_items.tier_min_qty` (applied-tier snapshot)

Admin product form gains: orderStep, wholesaleEnabled, sizeFa, seasonFa, descriptionFa.

## Verification (this build)

- typecheck PASS · lint 0 errors · unit **63/63** (incl. new pricing-core step tests) · production build PASS
- E2E-K (new MVP suite): **29/29** — category tree, facet presence/behavior (incl. variant-only color match), PDP section order, step enforcement (panel + server cart reject/accept), wholesale tier badge, wholesale toggle off→retail fallback→on, static pages
- Regression E2E-I (catalog): **30/30** · E2E-J (SSOT/ETag): **12/12**
- Bugs found & fixed during MVP E2E: cart qty form native `step` validation blocked the Persian server error (form now `noValidate`, server banner is the feedback path); successful cart qty update now redirects to clean `/cart` (no stale `?error=` banner).

## Owner decisions still open (unchanged from audit)

1. **Online payment gateway** — checkout currently creates `pending_payment` orders and finance confirms receipts manually (`payments.provider = disabled`). A gateway integration (e.g. Zibal/ZarinPal) is required before real-money launch; not built in this delivery.
2. **Price-bucket facet definition** — bucket presence uses the product's minimum retail tier across all units (sample tiers included, `startingPriceToman`), so in demo data only sub-1M buckets appear. If the owner wants per-unit (piece/meter) starting prices for buckets, that is a follow-up.
3. **Real launch pricing/stock** — seed tiers/stock are demo data. Production data entry happens via admin (SSOT), per-product catalogs regenerate from it.

## Local run

```bash
cd apps/web
npm install
npm run db:setup   # migrations + demo seed (PGlite)
npm run dev
```

Reset demo DB: delete `.local-db/` and re-run `db:setup`.
