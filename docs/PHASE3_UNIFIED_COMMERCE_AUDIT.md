# Unified B2C & B2B Commerce — Step A Audit

Date: 2026-12-25 · Base: `fde8a73` (Phases C/D/E) · Security fix: `f7a3934`

Scope of this audit: existing code, pages, DB schema, customer/pricing
model, supply logic — mapped against the Unified Commerce brief.
**No business behaviour was changed by this audit** (one security fix,
see §4).

## 1. What exists today

| Area | State |
|---|---|
| App | Next.js 15 / React 19 / TS / Tailwind 4, single app `apps/web/`, modular monolith |
| DB | PostgreSQL via Drizzle; local PGlite dual-mode; migration `0000` (30 tables) |
| Catalog | `/shop` (search, category-specific filters, sort), `/shop/[slug]`, `/products/[slug]` (gallery, variants, specs, care, related) |
| Categories | 3 roots (`upholstery`, `apparel`, `curtain-decor`) + 5 subcategories; SEO title/desc columns exist |
| Pricing | Server-only. `customerPrices` override → audience tier (`retail`/`wholesale`). Integer Toman. PDP shows retail tiers only; wholesale tiers shown to approved wholesale accounts |
| Availability | Derived: QC-passed physical lots → available/limited; supplier offers → supplier confirmation (qty hidden); made-to-order → pending. Supplier qty never shown as stock |
| Cart | Guest cookie cart + account cart; attach/merge on login; scoped mutations (fixed in `f7a3934`) |
| Checkout/orders | Transactional, server-priced, FIFO allocation with guarded updates, supplier lines → verification, `payments` row `disabled`, audit log |
| Accounts | Register/login/logout (scrypt, hashed sessions), profile, address book (ownership-checked), order history/detail, reorder |
| Customers | `type`: `retail`\|`wholesale`; `wholesaleStatus`: `none`\|`pending`\|`approved`\|`rejected`; business fields partially present (`businessName`, `nationalId`, `activityType`, `city`) |
| Wholesale application | **Not built** — no business-profile form, no approval flow (module shell only). Quotations tables exist, unused |
| Admin | Module shell only — no dashboard UI, no customer management |
| Homepage | Hero → trust strip → categories → featured → wholesale → samples → latest → story → blog → newsletter. No fabricated reviews (deliberate) |
| Blog/newsletter | DB articles; subscribe stores only |
| SEO | Layout metadata + PDP canonical/description; `/shop` metadata. **Missing:** sitemap, robots, JSON-LD, Open Graph, category-page metadata, filtered-URL noindex |
| Images | SVG brand patterns (DEMO-labelled); no WebP/AVIF pipeline, no lazy loading attrs |

## 2. Gap analysis vs the brief

### Customers & segmentation (§2–3 of brief)
- Only 2 of 5 segments modelled. `professional` (خیاط/مزون), `manufacturer`,
  `organization` types do not exist; neither do pricing audiences for them.
- Registration collects name/phone/password only — no city, no customer
  type selection (both columns/UX are cheap to add; `customers.city` exists).
- No business-profile completion, no `needs_info` wholesale status.
- Type-change audit logging: `auditLogs` table exists and is used for
  orders, but no customer-type-change events exist yet (nothing changes types today).

### Pricing (§4)
- Tier engine supports audiences but only `retail`/`wholesale` are seeded/used.
- PDP has no quantity calculator (shows tier table + unit price in purchase panel).
- Wholesale tier visibility policy is hard-coded (approved accounts only) — needs an owner decision before changing (§6, decision D1).

### Categories & supply transparency (§5–7)
- **No scarf/shawl (روسری و شال) category** — the brief's strategic priority.
  Existing roots: upholstery / apparel / curtain / decor subcategories.
- Products have `supplierId` but **no supply-source type** (لووما اختصاصی /
  مستقیم از تولیدکننده / نماینده رسمی / عمده‌فروش / سفارشی) and no
  "تولید اختصاصی LOOMA" flag — the badge cannot be shown honestly today.
- Lead time exists on `supplierOffers` but is not displayed on PDP.
- Product fields otherwise complete (composition, width, GSM, weave, color,
  pattern, MOQ, units, care; `techSpecs` JSONB for extras). Missing values
  correctly stay NULL — keep that rule.

### Homepage / PDP (§8–9)
- Homepage structure is close; hero copy is the approved Phase-B campaign
  («پیش از دوخت، دقیق انتخاب کن»), brief proposes different copy (decision D2).
- No dedicated LOOMA-exclusive collection section, no buying-guide section.
- PDP: wholesale tier table hidden for non-approved viewers; no calculator;
  no supply-source block; no bulk-inquiry CTA (quotations unused);
  sample purchase exists as a selling unit.

### Customer panel (§10)
- Present: dashboard(profile), addresses, orders, reorder.
- Missing: favorites, invoices view (derivable from orders), sample
  requests, wholesale requests/proforma, messages/support.
  One panel already — new sections must be conditional on customer type.

### Admin (§11) — not built
- No `/admin` routes. RBAC roles exist (`sales`, `admin`, `super_admin`)
  but nothing enforces them in a UI yet. Customer filters, totals,
  wholesale approval, CSV export all pending (was Phase H).

### SEO (§13)
- Missing: `sitemap.ts`, `robots.ts`, JSON-LD (Product, BreadcrumbList,
  Organization), Open Graph/Twitter cards, `metadataBase`, category
  metadata wiring (columns exist, unused), breadcrumb UI, filtered-URL
  noindex, image `loading="lazy"` + dimensions, WebP pipeline.
- URL structure is already short/readable (`/shop/[slug]`, `/products/[slug]`).

## 3. Schema adequacy

Current schema is **mostly sufficient**. Additive migration `0001` proposed
in the spec (Step B §8): product supply-source fields, customer profile
extensions, wishlist table. No destructive changes; `audience`/`type`
are free-text columns, so new values need no migration.

## 4. Security gate (completed before implementation, per brief)

PASS: server-side pricing everywhere; checkout ignores client totals;
scrypt passwords; sha256-hashed session tokens; cookies `httpOnly` +
`SameSite=Lax` (+`Secure` in production); login/register rate limiting;
open-redirect guard on `next`; ownership checks on addresses, order
detail/list, reorder; discount window/audience validation; QC-gated
stock allocation with guarded updates; seed refuses production by
default; no secrets in source (demo creds are seed-only, see below).

FIXED (`f7a3934`): cart item update/remove accepted any `itemId`
(IDOR) with unbounded qty → now cart-scoped + bounded 0..100000.
Browser-verified after fix.

Residual (documented, for hardening phase — not blockers):
1. Login page prints DEMO credentials → gate behind non-production env before launch.
2. Seed falls back to a known admin password if `LOOMA_SEED_FORCE=1`
   is used without `LOOMA_SEED_ADMIN_PASSWORD` → require env when forcing in production.
3. Rate limiter is single-process in-memory → Redis/Upstash at scale.
4. Newsletter subscribe has no rate limit (low risk).

## 5. Constraints carried into Step B

- One catalog/cart/order system for all segments — no separate wholesale shop.
- No fabricated claims: supply-source badge only when the DB value says so;
  no "دست اول"/factory claims without verified chain.
- DEMO data stays labelled «نمایشی» wherever shown.
- Brand tokens/assets/logo unchanged; Peyda still design-only (D2).
- Payments/SMS stay disabled until real providers are contracted.
