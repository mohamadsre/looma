# LOOMA MVP — Phase 1 Audit (pre-change baseline)

Date: 2026-12-26 · Branch: `arena/363ca24b-looma` (PR #3 open)
Method: full code/schema/service/seed inspection before any MVP change.
Rule applied: no existing feature removed; gaps closed additively.

## 1. Frontend / Backend structure — ✅ Ready
Next.js 15 (App Router, RSC + client islands) monolith in `apps/web`.
Domain modules under `src/modules/*` (catalog, pricing, cart, orders,
customers, inventory, admin), Drizzle ORM (PGlite local / Postgres prod,
`serverExternalPackages` configured). Single shared PDP purchase panel for
all customer levels (owner binding decision) — pricing differences are
server-side only.

## 2. Database & schema — ✅ Ready (additive gaps only)
Categories (self-tree, `isActive`, SEO fields), products, variants, media,
price tiers, customer prices, inventory lots/offers, carts, orders +
items (snapshots), payments, users/customers/addresses, articles.
Migration chain 0000–0004. Missing for MVP: product `sizeFa` (قواره),
`seasonFa`, `descriptionFa`, `orderStep`, `wholesaleEnabled`; order item
applied-tier snapshot. → migration 0005 (additive).

## 3. Products & categories — ⚠️ Restructure needed (Phase 2)
Seed roots: `scarf-shawl` (روسری و شال) + upholstery/apparel/curtain-decor.
Under scarf-shawl: jacquard/patterned/plain scarf + shawl + jacquard-shawl.
Nav already links «روسری و شال» → `/shop/scarf-shawl`. MVP tree must be
شال و روسری ← شال، روسری، پارچه خام روسری، سایر محصولات مرتبط; other roots
hidden from storefront (rows kept, `isActive=false`, re-activatable).

## 4. Variants & colors — ✅ Ready (minor)
`product_variants` (skuSuffix, nameFa, colorCode, isActive, sortOrder);
cart/PDP/catalog are variant-aware. No admin variant CRUD UI (seed/script
managed) — non-blocking; media↔variant assignment exists in admin.

## 5. Inventory — ✅ Ready
QC-passed lots = physical stock; supplier offers sellable only when
verified + fresh (≤7d); availability derived server-side everywhere.

## 6. Pricing — ✅ Mostly ready (Phase 4 gaps: toggle + retail clarity)
Server-only `resolveUnitPrice`: per-customer price → audience tier
(retail/professional/wholesale × unit, greatest minQty ≤ qty). Admin tier
editor supports add/remove rows, minQty/price edits per audience+unit;
min-price floor blocks under-pricing (sample exempt). Retail price =
retail tier at minQty 1 (no separate field). Missing: explicit per-product
wholesale enable/disable → add `wholesaleEnabled` (off ⇒ wholesale &
professional audiences fall back to retail tiers; PDP hides wholesale tables).

## 7. Cart & orders — ✅ Ready (Phase 5/6 gaps: step, tier snapshot)
One shared cart; **no price stored on cart rows** — unit prices resolved
server-side at cart read and **re-resolved at order creation** (client
totals ignored). MOQ enforced at add-to-cart and order creation.
Order items snapshot sku/name/unit/qty/unitPrice/lineTotal (+cost/supplier
for profit). Missing: order quantity step (e.g. multiples of 5) and the
applied tier (`tierMinQty`) snapshot for the order line.

## 8. Admin panel — ✅ Ready (gaps: new fields, categories)
Products (+specs/pricing/media/catalog sections), lots/QC, suppliers,
orders, customers (level/credit), quotations, articles, CEO dashboard.
No categories admin page (tree is seed/DB managed — architecture supports
it; admin CRUD is future work, non-blocking for launch).

## 9. Auth & users — ✅ Ready
Users + customer profiles, levels (retail / professional / wholesale
pending+approved / representative), credit limits, addresses, favorites.

## 10. Payment & shipping — ⚠️ Operational but MANUAL (launch decision)
Checkout fully re-validates/re-prices server-side and creates orders as
`pending_payment`; `payments.provider` defaults to `disabled` (zarinpal/
zibal/manual scaffolded, no gateway wired). Payment is confirmed manually
by admin against receipt (existing MVP flow); shipping methods exist with
temporary fees. **Online gateway integration is NOT part of Phases 1–10 as
written and needs an explicit owner decision before real-money launch.**

## 11. Storefront pages — ⚠️ Mostly ready (3 static pages missing)
Home, shop, category (`/shop/[slug]`), PDP, search (`/shop?q=`), cart,
checkout, login/register, account, order tracking (`/account/orders/[id]`
with carrier+tracking), wholesale, blog, compare — all exist.
Missing: `/about`, `/contact`, `/rules` (footer currently anchors to `/#story`).

## 12. SEO & responsive — ✅ Ready
Per-page metadata/OG/canonicals, filtered pages `noindex`, sitemap +
robots, Product/Breadcrumb/Organization JSON-LD, mobile-first layouts,
mobile nav, sticky filter sidebar on desktop.

## 13. Product catalog (Phase I) — ✅ Ready, preserved
Per-product variant-aware preview + PDF (SSOT content-addressed ETag,
precise invalidation), admin catalog section. PDP integration keeps the
catalog last (Phase 7 item 12 ✓).

## Phase 7 PDP order — ⚠️ Reorder needed
Now: gallery | title/availability → panel (color/unit/qty/price/add) →
extras → tier tables + specs → catalog. Target: specs & wholesale table
before the buy panel; care/description after add-to-cart; catalog last.
Achieved by slot surgery (no panel internals rewrite). Note: no product
`descriptionFa` field exists today → added in 0005.

## Summary

| Phase | State before | Action this round |
|---|---|---|
| 2 Categories | Multi-root tree | MVP tree in seed, remap products, deactivate others, nav label |
| 3 Filters | composition/color/width/pattern/availability/unit/price-range exist, global facets | Category-scoped facets; + نوع محصول، قواره، فصل، رنگ واریانت، باکت قیمت؛ hide empty |
| 4 Pricing | Server tiers exist | + `wholesaleEnabled` toggle (service + PDP + admin) |
| 5 Units/step | meter/roll/piece/sample; MOQ ✓; no step | piece label «عدد»; + `orderStep` enforced cart/checkout/panel |
| 6 Cart/orders | Server-priced, re-priced at order ✓ | + tier snapshot on order line (+cart line display) |
| 7 PDP | Panel-first | Slot reorder: specs+tiers before panel; care/description after |
| 8 Catalog | Ready | Preserved; `sizeFa/seasonFa/descriptionFa` join SSOT content hash? (hash includes rendered fields — description not rendered in PDF; size/season not in PDF specs, so hash unchanged by design) |
| 9 Pages | 3 static missing | Add /about /contact /rules + footer links |
| 10 UI | Brand/responsive ready | MVP wording updates (nav/shop titles) |

Payment gateway: flagged above — owner decision required; not silently built.
