# LOOMA Phase 3 — Repository Audit & Implementation Plan

**Status: Phase A (audit) complete. No application code has been written yet —
per brief §2/§11, major coding starts only after this plan is approved.**

---

## 1. Repository audit findings (verified 2026-12-25)

### 1.1 Git state
- Current branch: `arena/363ca24b-looma` @ `6215051` (clean working tree).
- **PR #1 is MERGED** into `main` (merge commit `39fd81a`, 2026-12-25).
  Phase 1+2 brand work is therefore on `main`; Phase 3 work on this branch
  will form PR #2 when ready. Nothing was overwritten or deleted.
- Note: the owner's font-upload commit (`6708fac`) is in the merged history;
  the font *binaries* were untracked in `6215051` and live only locally in
  gitignored `fonts/` (see §7, decision D2).

### 1.2 What exists (brand platform — complete)
| Area | Verified content |
|---|---|
| SVG masters | **68 files** — brand 23 · graphic 4 · pattern 3 · print 24 · digital 14 (`assets/`, 440 KB) |
| Exports | **44 transparent PNGs** (1800px) + **24 PDF** proof renders (`exports/`, 8.4 MB) |
| Docs | Brand Guidelines HTML (13 chapters, **39/39 asset references resolve**), Phase-2 production audit |
| Tooling | `tools/generate_svg_assets.py`, `tools/export_assets.py` (Python) |
| Fonts (local only) | Peyda Regular + Black in gitignored `fonts/`; Vazirmatn/Plus Jakarta Sans (SIL OFL) used as fallbacks/substitutes in renders |

### 1.3 What does **not** exist (application — greenfield)
- No `package.json`, no Node app, no routes/components, no API, no database,
  no migrations, no tests, no CI, no env configuration. **Phase 3 starts from
  scaffolding**, reusing the brand assets as-is (no asset recreation).

### 1.4 Toolchain available in this environment
- Node **v22.22.3**, npm **10.9.8**; npm registry reachable (allowlisted).
- **No PostgreSQL server and no Docker** in the sandbox → development/tests
  will use **PGlite** (embedded Postgres via Drizzle) against the same schema;
  production uses real PostgreSQL via `DATABASE_URL`. One schema, two drivers.
- Python 3.11 (existing brand tooling) stays untouched.

### 1.5 Broken / incomplete functionality
Nothing is "broken" — there is no application yet. Brand-side placeholders that
the platform must **not** invent data for: product specs, prices, stock, QR
codes, reviews (brief §14: never fabricate).

---

## 2. Target architecture (modular monolith)

One deployable **Next.js (App Router) + TypeScript** application in
`apps/web/`, keeping the repo root for brand assets/docs/tools. Brand files are
synced into `apps/web/public/brand/` by a build script (generated, gitignored)
so the storefront serves the *approved* assets without duplicating them in git.

```
apps/web/
  src/
    app/            # routes (fa RTL default locale)
      (storefront)/ # /, /shop, /products/[slug], /sample, /wholesale, /blog…
      account/      # retail + wholesale customer area
      admin/        # dashboard modules (§11)
      api/          # route handlers: auth, webhooks, import, upload
    modules/
      catalog/ inventory/ pricing/ suppliers/ orders/
      customers/ wholesale/ content/ payments/ cart/
    components/     # ui (design-system) + storefront + admin
    lib/            # auth, db, env, validation (zod), money, seo, analytics
    db/             # drizzle schema + migrations (shared dev/prod)
  public/brand/     # synced brand assets (generated)
packages/           # only if/when extraction is justified (db, ui)
```

Stack decisions:
- **Tailwind CSS v4** with `@theme` tokens generated from the approved palette
  (Cypress `#143632`, Ivory `#F4EFE6`, Gold `#C49B4B`, Charcoal `#1A1D1C`,
  Stone `#626563`; radius 4/8/10/12; hairline `#DDD6C8`).
- **Drizzle ORM + PostgreSQL**; PGlite for local dev/tests; drizzle-kit
  migrations committed to git. Money = **integer Toman** everywhere (no floats).
- **Zod** schemas in `lib/validation`, shared by Server Actions and API routes.
- **Auth:** credentials + mobile-OTP (provider behind config, stubbed disabled
  until real SMS credentials exist), httpOnly sessions, RBAC roles:
  `customer · wholesale · sales · admin · super_admin`. Audit log table for
  sensitive admin actions.
- **Payments:** `PaymentProvider` interface + disabled manual/stub driver.
  ZarinPal/Zibal adapters land behind env flags only with real credentials
  and sandbox tests — never claimed operational before then (§10).
- **Media:** storage abstraction (local disk in dev → S3-compatible in prod),
  `next/image` optimization, lazy loading; weave-pattern placeholders until
  real photography (§14).
- **Fonts:** Vazirmatn (SIL OFL) self-hosted now for guaranteed legal serving;
  Peyda via licensed webfont files supplied at deploy time through env/CDN —
  never committed to this public repo (decision D2).

---

## 3. Data model outline (Drizzle/Postgres)

| Entity | Key fields / notes |
|---|---|
| `users` | phone (unique), name, role, status |
| `customers` | type `retail\|wholesale`, wholesaleApplication fields (company, nationalId, activity), tier, salesRepId |
| `suppliers` | name, contacts, paymentTerms, reliabilityNotes, leadTimeDays |
| `supplier_offers` | productId × supplierId: purchasePriceToman, reportedAvailability, minQty, leadTimeDays, lastVerifiedAt — **reported ≠ confirmed stock** |
| `categories` | parentId tree, slug, fa/en names, seo fields |
| `products` | sku (unique), slug, names fa/en, categoryId, composition, widthCm, gsm (nullable = unverified), weight, colour, pattern, texture, origin (verified only), supplierId (primary), status, sellingUnits[], moq, sampleAvailable, care instructions, tech specs (jsonb) |
| `product_media` | productId, kind (`image\|macro\|video`), url, sortOrder, alt fa |
| `lots` | sku/product, lotNo, supplierId, receivedQty, qcStatus (`pending\|passed\|failed`), receivedAt — full traceability chain |
| `inventory` | per product+lot: onHandQty, reservedQty, source (`physical\|supplier\|consignment\|made_to_order\|custom`) — derived availability, never supplier-reported as on-hand |
| `price_tiers` | productId, audience (`retail\|wholesale`), unit (`meter\|roll\|piece\|sample`), minQty, priceToman |
| `carts` / `cart_items` | session/user cart; unit + qty + tier snapshot |
| `orders` / `order_items` | totals Toman, status machine (pending → supplier_verification → confirmed → processing → shipped → delivered / cancelled / refunded), lot allocation, source flags, notes |
| `addresses`, `shipments` | customer addresses; method, tracking, cost |
| `payments` | orderId, provider, authority, amountToman, status (config-gated) |
| `quotations` | wholesale RFQ → priced quote → converted to order; proforma PDF reference |
| `discounts` | code/percent, validity, audience |
| `articles` | CMS blog/education: slug, fa content, seo, status |
| `audit_logs` | actor, action, entity, before/after (jsonb), createdAt |

Availability derivation (single source of truth in `modules/inventory`):
physical on-hand+QC-passed → **Available**; low on-hand → **Limited stock**;
supplier-sourced → **Supplier confirmation required** (order triggers verify
task, price re-verified before confirmation); made-to-order/custom →
**Made to order** with lead time from supplier offer; else **Temporarily
unavailable**. UI always shows the fa label + explanation, never raw numbers
for unverified stock.

Indexes: `products(sku)`, `products(slug)`, `products(category_id, status)`,
`lots(product_id, lot_no)`, `inventory(product_id, lot_id)`,
`orders(customer_id, status)`, `supplier_offers(product_id)`.

---

## 4. Route map (initial)

Storefront (RTL fa): `/` · `/shop` · `/shop/[categorySlug]` · `/products/[slug]`
· `/samples` · `/wholesale` (landing + tier explanation) · `/wholesale/apply`
· `/quotations/[id]` · `/blog`, `/blog/[slug]` · `/about`, `/contact`, `/faq`
Account: `/account` (profile, addresses, orders, reorder, invoices, quotations)
Wholesale: `/account/wholesale` (tier prices, proforma downloads, reorder)
Admin (`/admin`, RBAC-guarded): overview, products (+CSV/Excel import with
row-level validation report), categories, inventory, lots, suppliers, orders,
customers, wholesale accounts, pricing, quotations, discounts, shipping,
content, reports, settings, users/roles, audit log.
API: `/api/auth/*`, `/api/payments/[provider]/callback`, `/api/import/products`,
`/api/uploads`, `/api/health`.

SEO (§13): per-route fa metadata, `Product`/`Offer` JSON-LD on PDPs,
`FAQPage` on education pages, sitemap/robots, canonical slugs, internal
links (category ↔ related ↔ blog), conversion-event taxonomy stub
(`view_item`, `add_to_cart`, `begin_checkout`, `purchase`, `sample_request`,
`wholesale_apply`) behind an analytics adapter (no fake data).

---

## 5. Phased implementation plan (B–J) with acceptance gates

Each phase ends with: `typecheck` + `lint` + relevant tests + production
build + responsive review + changed-files report. No phase merges with
red gates.

| Phase | Scope | Acceptance highlights |
|---|---|---|
| **B** Foundation | Scaffold `apps/web` (Next+TS+Tailwind v4 tokens), RTL layout, header/footer from approved artboards, brand-asset sync script, Vazirmatn self-host, env template, CI checks (typecheck/lint), PGlite dev DB wiring, health route | App boots; header matches `LOOMA_Web_Header` artboard; tokens match guidelines |
| **C** Homepage + catalog | Homepage §4 sections, category pages, search with autocomplete (SKU/name), product cards, seed-data pipeline (clearly-labelled sample data, never presented as real stock) | Lighthouse-minded images; filters skeleton |
| **D** PDP + filtering | Full PDP (§9): gallery/macro/video slots, spec table with verified/unverified states, unit selector, tier prices, lot warning, sample CTA, related products; combinable textile filters (§8) incl. mobile drawer | Availability labels derived from inventory module |
| **E** Cart/checkout/accounts | Cart, addresses, checkout (payment stub driver), orders + status tracking, auth (credentials + OTP interface), order history/reorder | Zod-validated flows; Toman integer math; error/empty states |
| **F** B2B/wholesale | Business application → approval → tier pricing, quotations workflow, roll/bulk purchase, proforma PDF generation (from invoice artboard), WhatsApp deep-link CTA (configured number only) | Wholesale prices invisible to retail; quotation→order conversion |
| **G** Inventory/suppliers/lots | Supplier CRUD + offers, lot receiving + QC, allocation on order confirmation, supplier-verification task queue | Supplier-reported stock never shown as on-hand |
| **H** Admin | All §11 modules incl. CSV/Excel import with validation report, discounts, shipping settings, content CMS, reports, RBAC + audit log | Bulk import rejects bad rows with reasons; admin actions logged |
| **I** SEO/analytics/security | Structured data, sitemap, events, rate limiting, CSRF (framework-native), upload hardening, security headers, backup runbook | Rich-result-ready PDPs; headers verified |
| **J** Hardening & docs | Full test pass, a11y check, performance budget, deployment docs (build, env, migrations, rollback), handover checklist | Production build green; runbook merged |

## 6. Decisions needed from the owner (blockers marked ★)

- **D1 ★ Stack approval:** single Next.js modular monolith in `apps/web/`
  (vs. monorepo packages from day one). Recommendation: single app first.
- **D2 ★ Peyda webfont licence:** production may serve Peyda only under a
  webfont licence. Until then: Vazirmatn (OFL) is the served font; Peyda
  files stay local/gitignored. Supply licensed webfont files at deploy time.
- **D3 ★ Payment gateway:** ZarinPal or Zibal (account + credentials later);
  until then checkout runs with the disabled stub driver.
- **D4 ★ SMS/OTP provider** for mobile login (e.g. Kavenegar/Melipayamak).
- **D5 Hosting/domain:** Iran-based host + CDN, domain + eNamad for trust.
- **D6 Product data & photography:** who supplies real SKUs, specs, lots and
  photos; until then the platform ships with labelled demo seed data only.
- **D7 Staging strategy:** staging subdomain + seed/reset procedures.

## 7. Recommendation

Approve D1–D2 to unblock, then execute **Phase B** as the first PR-sized
change (scaffold + design-system integration + RTL shell + checks), presented
with preview URL before Phase C begins. Phases C–J then proceed incrementally
per §16 of the brief, each closing with build/test evidence.
