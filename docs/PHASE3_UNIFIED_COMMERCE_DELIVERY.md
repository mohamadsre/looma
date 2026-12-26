# Unified B2C & B2B Commerce — Step E Delivery Report

Date: 2026-12-25 · Commits: `f7a3934` (security fix), `b7c4557` (A+B),
`00e1c35` (C1), `fafde91` (C2), `82e5ea2` (C3), `c5e6d8f` (C4)
Branch: `arena/363ca24b-looma` · PR #3 updated, **not merged** (owner approval required)

Owner decisions applied: **D1** wholesale prices public, purchase gated ·
**D2** brief hero copy · **D3** DEMO-labelled scarf seed · **D4** dedicated
professional pricing audience.

## 1. Customer segmentation strategy (delivered)

One account, one panel, one cart, one order system for everyone.
`customers.type`: retail · professional (خیاط/مزون) · wholesale ·
manufacturer · organization. Pricing audiences: retail · professional ·
wholesale (manufacturer/organization use wholesale after approval).
Approval: retail immediate; professional after business-profile completion;
B2B types via `pending → approved | rejected | needs_info`, every change
audit-logged. Representatives remain architectural only (`users.role`).

## 2. Page / UX map (delivered)

- Header: approved logo, category nav (incl. روسری و شال, تولید اختصاصی,
  خرید عمده), search, account, cart.
- Home: hero (brief copy) → trust strip → LOOMA-exclusive collection
  (DB-flagged) → 4 category roots → featured → wholesale band → samples →
  latest → story → blog → newsletter.
- Category: `/shop/[slug]` with SEO metadata from DB, canonical, filtered
  views `noindex`.
- PDP: gallery, specs, supply-source block + exclusive badge, lead time,
  availability (derived), audience tier tables (public), live quantity
  calculator (server tiers), favorites, bulk-inquiry CTA, related items.
- `/looma-exclusive` collection landing + B2B production CTA.
- `/wholesale` terms/steps landing.
- Panel: dashboard, profile, addresses, orders, invoices, favorites,
  reorder; conditional business profile + wholesale requests.
- Admin: dashboard counters + audit stream, customers (filters, aggregates,
  audited classification, internal notes), quotation pricing queue, CSV export.

## 3. Database changes

Migration `0001_clever_hammerhead.sql` (additive only): products
`brand_name`, `supply_source_type` (+index); customers `contact_person`,
`product_interests`, `approx_monthly_volume`, `business_description`;
new `wishlist_items`. Free-text extensions need no DDL (customer types,
audiences, `needs_info` status). Rollback-safe: columns are nullable/new.

## 4. Changed files (summary)

Security fix (cart scoping) · schema+migration+seed · customers/pricing
types & services · auth (city/type registration) · account (business,
favorites, invoices, quotations) · catalog (exclusive list, supply labels,
card badge) · PDP & homepage · `/looma-exclusive`, `/wholesale` landings ·
admin (layout, dashboard, customers, quotations, actions, CSV route) ·
SEO (sitemap, robots, JSON-LD, metadata) · docs (audit, spec, this report).
Full list: `git show --stat` per commit above. `assets/`/`exports/` untouched.

## 5. Screenshots

`docs/phase-e-screenshots/`: home-c2, pdp-scarf, cart-mixed, checkout,
order-detail, shop-badges, admin-dashboard, admin-customer,
home-mobile, pdp-mobile. Preview: https://3000-ik0v6uf9p2segm99ux8bc.e2b.app

## 6. Test results (Step D validation)

Gates per stage: typecheck ✓ · lint ✓ (0 warnings after cleanup) ·
unit tests 10/10 ✓ · production build ✓.

Browser E2E (production build, real server actions):
- Security: cart IDOR fixed & regression-tested; admin RBAC blocks retail.
- Pricing/access: guest sees public wholesale tier + gated note;
  professional cart prices at professional tier (۴۳۰٬۰۰۰); wholesale
  registration → business profile → pending; admin approval audited;
  CSV export HTTP 200 with correct header.
- Orders: mixed physical+supplier order totals exactly ۲٬۸۰۰٬۰۰۰ تومان,
  status supplier_verification, stock reserved from QC-passed lots only.
- Flows: favorites toggle, quotation request → admin pricing (۲۵٬۰۰۰٬۰۰۰).
- SEO (curl): sitemap 38 URLs, robots rules, Product/BreadcrumbList/
  Organization JSON-LD, canonicals, filtered-shop `noindex`.
- Responsive: mobile (390px) home + PDP screenshots verified.
- Performance (local, indicative only): TTFB 12–48 ms on this sandbox;
  First Load JS ≈103–109 kB; brand/media assets are light SVGs with lazy
  thumbnails. No field CWV data exists yet (no domain/analytics).

## 7. SEO report

Done: sitemap.xml (DB-driven), robots.txt, metadataBase + OG/Twitter,
Organization/Product/BreadcrumbList schema (availability mapped from
derived status; supplier items = PreOrder), canonical URLs, category SEO
fields wired, filtered-URL noindex, descriptive alt text preserved on
DEMO media («عکس واقعی نیست» disclosures remain in data).
Not done: WebP/AVIF conversion (no real photography exists yet — current
media are labelled brand-pattern DEMO SVGs), Search Console submission
(needs launch domain), CWV field measurement (needs production hosting).

## 8. Remaining / next steps (honest list)

1. **Payments** — gateway not contracted; orders record `disabled`
   payments only. **SMS OTP** — provider interface exists, disabled.
2. **Real catalogue data** — all products/prices/stock/photos are DEMO.
   Scarf exclusive products need real specs, photos and production lots.
3. **Production infra** — real PostgreSQL via `DATABASE_URL`, hosting,
   domain (`NEXT_PUBLIC_SITE_URL`), TLS, backups, monitoring, env secrets.
4. **Admin depth** — product/catalog CRUD UI, Excel import, full
   accounting (expenses exist as tables only), CRM follow-up UI.
5. **Hardening leftovers** — gate DEMO login hints to non-production,
   require seed admin password env when forcing production seed,
   shared-store rate limiting (Redis/Upstash) at scale.
6. **Content** — buying guides and category editorial copy (real text),
   FAQs/terms/shipping/returns pages (footer placeholders today),
   contact details (real phone/address must be supplied by owner).
7. **Representatives (group 5)** — intentionally not built; architecture only.

Nothing above is claimed as production-ready. PR #3 awaits owner review
and explicit merge approval.
