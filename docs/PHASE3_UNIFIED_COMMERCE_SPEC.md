# Unified B2C & B2B Commerce — Step B Specification (UX / Product)

Date: 2026-12-25 · Based on `PHASE3_UNIFIED_COMMERCE_AUDIT.md`
Status: **awaiting owner decisions D1–D4 (§9) before Step C**

Visual direction unchanged: Cypress `#143632`, Ivory `#F4EFE6`, Matte Gold
`#C49B4B`, Charcoal `#1A1D1C`, Stone `#626563`; 70% Premium Minimal /
30% Modern Textile; Mobile First RTL; approved logo asset only.

## 1. Customer segmentation (one account, one panel, several prices)

`customers.type` extends to: `retail` (عادی) · `professional` (خیاط/مزون) ·
`wholesale` (فروشگاه/عمده‌فروش) · `manufacturer` (تولیدکننده) ·
`organization` (سازمان/شرکت). Group 5 (representatives) stays architectural
only — `users.role` already reserves sales roles; no commission system now.

Pricing audiences (`priceTiers.audience`): `retail` · `professional` ·
`wholesale`. Resolution order stays: per-customer override → audience tier.
`manufacturer`/`organization` priced as `wholesale` audience + quotation
flow for large/custom orders. No stacked discounts: one audience, one tier,
optional single discount code (existing rule).

Approval model:
- `retail`: immediate.
- `professional`: immediate at registration (type self-declared);
  professional pricing activates after business-profile completion
  (name of workshop/brand + city + activity) — still self-serve, no queue.
  *(Alternative in D4.)*
- `wholesale`/`manufacturer`/`organization`: register freely, then submit
  business profile → `wholesaleStatus`: `none → pending → approved |
  rejected | needs_info` (add `needs_info`). Wholesale prices unlock at
  `approved`. Every status/type change writes an `auditLogs` row.

Registration (minimal): name, mobile, password, city, customer type.
Business profile (B2B types): business name, buyer contact person,
city/address, activity type, needed product areas, approx. purchase
volume, notes → stored on `customers` (see migration §8).

## 2. Category architecture

Keep existing roots, add the strategic one (slugs are SEO-stable, never renamed):

```
scarf-shawl        روسری و شال            ← strategic priority, featured first
  jacquard-scarf   روسری ژاکارد
  patterned-scarf  روسری طرح‌دار
  plain-scarf      روسری ساده
  shawl            شال
  jacquard-shawl   شال ژاکارد
curtain-decor      پارچه پرده   (existing)
  curtain-sheer, curtain-tulle(new), curtain-jacquard(new),
  curtain-satin(new), curtain-heavy(new), decor-fabric(new)
upholstery         پارچه رومبلی و مبلمان (existing, subs kept)
apparel            پارچه پوشاک (existing, subs kept/extended)
looma-exclusive    تولید اختصاصی LOOMA  ← landing/collection route, not a product category
```

`/looma-exclusive` = collection landing (story, QC, products flagged
`isLoomaExclusive`, MOQs, wholesale CTA, cooperation form → quotation).
Scarf seeding: DEMO-labelled only (decision D3) — no fake "real" products.

## 3. Supply-source transparency

New product fields (migration §8): `supply_source_type`
(`looma_exclusive|direct_producer|official_rep|wholesaler|custom_order`),
`is_looma_exclusive` derived from it. Display rules:
- `looma_exclusive` → badge «تولید اختصاصی LOOMA» (only source allowed to claim it)
- others → exact neutral labels from DB; «دست اول» never rendered.
- Supplier stock remains `supplier_confirmation` — never "موجود در انبار".

## 4. Homepage wireframe (existing sections kept, reordered/extended)

1. Header (logo asset, category menu, search, account, cart, «همکاری عمده»)
2. Hero — copy per D2; CTAs: مشاهده محصولات / همکاری و خرید عمده;
   visual: brand pattern + exclusive-collection callout (no fake photos)
3. Trust strip (شفافیت منبع تأمین، قیمت پلکانی، کنترل کیفیت، نمونه) — factual only
4. **کالکشن تولید اختصاصی LOOMA** (new, scarf-led)
5. روسری و شال (featured category block)
6. پارچه پرده · 7. پارچه رومبلی · 8. پارچه پوشاک (category blocks)
9. محصولات پرفروش (featured flag) · 10. محصولات جدید (latest)
11. پیشنهادهای خرید عمده (wholesale band → /wholesale landing)
12. همکاری با تولیدکنندگان و فروشگاه‌ها (B2B band → application)
13. مزیت‌های خرید از LOOMA · 14. راهنمای انتخاب و خرید پارچه (article-backed)
15. مقالات آموزشی · 16. خبرنامه · 17. Footer (درباره/تولید اختصاصی/روش تأمین/
    کنترل کیفیت/راهنمای خرید/شرایط ارسال/مرجوعی/قوانین عمده/تماس/سؤالات متداول)

## 5. Product page (PDP) upgrades

Keep current layout; add:
- Supply-source block + exclusive badge (when flagged), lead-time line
  for supplier/made-to-order (from verified offers, labelled as estimate).
- **Tier table for the viewer's audience + public retail table** per D1;
  each row: نوع خرید | بازه مقدار | قیمت واحد. “N مانده تا پلکان بعدی” hint.
- **Quantity calculator**: qty input → live line total from the *server-provided*
  tier list (display only; cart/order always re-price server-side).
- CTAs: افزودن به سبد · درخواست نمونه (sample unit where allowed) ·
  استعلام سفارش عمده (→ quotation request prefilled with product).
- Breadcrumb (SEO + wayfinding). Related products (same category).

## 6. Single customer panel (conditional sections)

Sidebar stays one panel; sections appear by capability:
همیشه: داشبورد · اطلاعات حساب · آدرس‌ها · سفارش‌ها · فاکتورها ·
علاقه‌مندی‌ها · سفارش مجدد · پیام‌ها/پشتیبانی
حرفه‌ای/عمده/سازمانی: درخواست نمونه · درخواست‌های عمده ·
پیش‌فاکتورها · تکمیل پروفایل کسب‌وکار (with status banner)

Invoices: order-derived invoice view (print-friendly) — no new money
records; payments stay disabled until gateway phase.

## 7. Admin panel MVP (new `/admin`, server-side RBAC)

Roles: `sales` (view + wholesale queue), `admin` (full ops), `super_admin`.
MVP scope: dashboard counters (factual, DB-derived) · customers list
(filters: type/status/city/search; totals: order count, spend, last order,
wholesale volume) · customer detail (change type/status + audit, internal
notes via `customerFollowups`, default price-tier access) · wholesale
approval queue · CSV export (customers/orders) · audit log view.
Out of MVP: Excel import, full accounting/CRM (existing tables reserved).

## 8. DB migration proposal (0001 — additive only, safe)

- `products`: + `supply_source_type TEXT`, + `brand_name TEXT` (nullable)
- `customers`: + `contact_person TEXT`, + `product_interests TEXT`,
  + `approx_monthly_volume TEXT`, + `business_description TEXT`
  (existing `businessName/nationalId/activityType/city` reused)
- `wishlist_items` (new): customer_id, product_id, variant_id, unique triple
- `quotations`/`quotation_items`: already exist — wire UI + flow (no change)
- Free-text value extensions (no DDL): customer types, audiences,
  `wholesaleStatus='needs_info'`
- Indexes: `products(supply_source_type)`, `wishlist_items(customer_id)`

Rollback: additive columns/table only; safe to leave unpopulated.

## 9. Decisions needed from owner (blocking Step C)

- **D1 — Wholesale price visibility:** (a) approved accounts only [current],
  (b) public display, purchase gated by approval.
- **D2 — Hero copy:** keep Phase-B campaign «پیش از دوخت، دقیق انتخاب کن»
  or adopt brief copy «پارچه را دقیق انتخاب کنید؛ مطمئن تأمین کنید».
- **D3 — Scarf category seed:** DEMO-labelled scarf products now, or empty
  collection landing until real products/photos exist.
- **D4 — Professional pricing:** own `professional` audience tiers (needs
  seeded tier data per product) vs retail tiers + volume steps only.

## 10. SEO plan (Step C/D)

`sitemap.ts` (static + DB products/categories/articles), `robots.ts`,
JSON-LD Organization + BreadcrumbList everywhere, Product schema on PDP
(price/availability mapped from derived status — supplier items use
`PreOrder`/`LimitedAvailability`, never fake stock), OG/Twitter metadata,
`metadataBase` (env-driven, placeholder domain until launch),
category metadata from `seoTitleFa/seoDescFa`, breadcrumb UI,
`noindex` on filtered query pages, lazy images + width/height,
self-canonical pagination (shop keeps single-page filtered lists; no
duplicate-content variants). Educational category content only where
real text exists — no thin generated pages.

## 11. Implementation sequence (each with full gates + browser E2E)

- **C1** Migration 0001 + segmentation (types/audiences, registration
  fields, business profile + approval statuses + audit) + customer panel
  conditional sections + favorites + invoices view.
- **C2** Categories (scarf tree + landing pages), supply-source display,
  PDP calculator + tier tables + bulk inquiry (quotation flow), homepage
  sections per §4, `/looma-exclusive` + `/wholesale` landings.
- **C3** Admin MVP (§7) with RBAC server enforcement.
- **C4** SEO pack (§10) + performance pass (lazy media, metadata).
- **D** Validation: gates, pricing/access/cart integration tests,
  mobile+desktop screenshots, SEO/performance audit report.
- **E** Delivery report per brief §16.

Payments/SMS/hosting remain out of scope until providers are contracted
(Phase J runbook). PR #3 is **not** merged without explicit approval.
