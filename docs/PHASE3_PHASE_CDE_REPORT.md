# Phase 3 — Phases C/D/E Report (Catalog, Cart/Blog, Accounts & Checkout)

Date: 2026-12-25 · Branch: `arena/363ca24b-looma` · App: `apps/web/` (single Next.js modular monolith)

> C, D and E ship as **one reviewable commit** because the app shell
> (layout/header/format) was touched by all three stages; splitting would
> have produced non-building intermediate commits. Sections below review
> each stage separately.

## Phase C — Database + Catalog

- PostgreSQL schema via Drizzle (`src/db/schema.ts`, migration
  `drizzle/0000_motionless_ultimates.sql`): users, sessions, customers,
  addresses, suppliers, categories, products/variants/media, price tiers,
  customer-specific prices, supplier offers, lots, inventory + movements,
  carts/items, orders/items, payments, quotations/items, discounts,
  expenses, follow-ups, articles, newsletter subscriptions, audit logs.
  All money/qty are **integer Toman / integer units** (no floats).
- Local development runs embedded PGlite (`.local-db/`, gitignored);
  `DATABASE_URL` switches to real PostgreSQL. Seed is DEMO-labelled and
  guarded in production (`LOOMA_SEED_FORCE=1` required).
- Server-side pricing only: customer override → audience tier
  (`modules/pricing/service.ts`). Client-sent prices are never trusted.
- Availability is **derived, never stored from supplier claims**:
  physical/consignment stock from QC-passed lots → available/limited;
  supplier offers → `supplier_confirmation` (quantity hidden);
  made-to-order offers → `made_to_order`; otherwise unavailable.
- Routes: `/shop` (search, category-specific filters, sort), `/shop/[slug]`,
  `/products/[slug]` (gallery, variants, tier table, specs, care,
  related), live homepage from DB. Rebuilt homepage has **no fabricated
  reviews**.

## Phase D — Cart, Blog, Newsletter

- Guest cookie cart + logged-in cart (`/cart`): add/update/remove with
  server-side product/unit/MOQ validation; priced view re-resolves prices
  server-side; unpriced lines are flagged, never silently zeroed.
- Blog (`/blog`, `/blog/[slug]`) from `articles`; newsletter subscribe
  action stores subscriptions only (idempotent, no fake sends).
- DEMO badge variant changed to solid gold (`bg-gold text-cypress`) after
  visual QA found the translucent variant illegible over card patterns.

## Phase E — Accounts, Checkout, Orders

- Auth: register/login/logout with scrypt password hashing, hashed
  session cookie (`looma_session`, 30 days), Zod validation, in-memory
  rate limiting, safe same-site `next` redirects. SMS OTP interface
  exists (`lib/sms.ts`) but the provider is **disabled** — it never
  claims a message was sent.
- Header account button links to `/login` or `/account` by session.
- Guest cart attaches on login/register (adopt or merge), and lazily via
  `ensureCurrentCart`.
- Account area (`/account`, `/account/addresses`, `/account/orders`,
  `/account/orders/[id]`): profile, address book (add/default/delete,
  ownership-checked), order history/detail, reorder (re-priced server-side).
- Checkout (`/checkout`): saved-address or new-address snapshot, shipping
  method, optional discount code, note. Shipping tariffs are **temporary
  placeholders** in `lib/shipping.ts` (post 45,000 / tipax 68,000 /
  pickup 0 Toman) until carrier contracts exist.
- Order creation is **transactional and server-priced**
  (`modules/orders/service.ts`):
  - re-validates product status, unit, MOQ; re-prices every line;
  - allocates physical stock FIFO from **QC-passed lots only** with a
    guarded update (`onHand − reserved ≥ take`) — no overselling;
  - writes `reserve` inventory movements + audit log;
  - supplier/made-to-order lines → `verificationStatus=pending`, order
    status `supplier_verification` (never auto-confirmed);
  - inserts a `payments` row with provider from `PAYMENT_PROVIDER` env or
    `disabled`, status always `disabled` until a real gateway is
    configured **and tested** — no fake payment success anywhere.
- Persian date formatting (`formatDateFa/TimeFa`) for account/order UIs.

## Verification (actual results)

Gates: `typecheck` PASS · `lint` PASS (0 problems) · tests 10/10 ·
`next build` PASS. Runtime smoke: all routes HTTP 200 (account/checkout
307 → login when anonymous).

Browser E2E (puppeteer-core against the production build):

1. Retail DEMO login → `/account` ✓
2. Add 2 m physical (LM-UP-1001, 450,000/m) + 5 m supplier linen
   (LM-AP-2001, 380,000/m, MOQ 5) → cart subtotal exactly
   **۲٬۸۰۰٬۰۰۰ تومان** ✓
3. Checkout: saved/new address, pickup shipping, payment-disabled
   notice visible ✓ → order placed, lands on
   `/account/orders/[id]?created=1` ✓
4. Order detail: status «در حال تأیید تأمین و قیمت», supplier line marked
   «در انتظار تأیید تأمین‌کننده», payment «در انتظار پیکربندی درگاه» ✓
5. DB check: order `supplier_verification`, total 2,800,000; payment row
   `disabled/disabled`; inventory reserved = 2 (onHand 300 → balance 298);
   `reserve` movement + audit log present; cart emptied ✓
6. Guest→login cart attach ✓ · address add ✓ · register new user ✓

Screenshots: `docs/phase-cd-screenshots/` (4), `docs/phase-e-screenshots/`
(cart-mixed, checkout, order-detail, shop-badges).

Bugs found & fixed during E2E:
- `redirect()` inside `try` in checkout action was swallowed by the
  generic catch (order created but error page shown) → redirect moved
  outside `try`, `NEXT_REDIRECT` rethrown defensively.
- Guest-cart attach missed the case where the user already had a cart →
  explicit attach/merge at login & register.

## Database changes

- One generated migration: `apps/web/drizzle/0000_motionless_ultimates.sql`
  (initial schema, 30 tables). Regenerate with `npm run db:generate`;
  local setup/seed: `npm run db:setup` / `npm run db:seed`.
- No production database exists yet; nothing to migrate in production.

## Known limitations (honest)

- Payment gateway: **not integrated** (disabled records only).
- SMS: **no provider contracted**; OTP interface returns `disabled`.
- Shipping tariffs: temporary placeholders, not contracted rates.
- Rate limiter is single-process in-memory (replace with Redis/Upstash
  when scaling).
- Local DB is embedded PGlite for development; production PostgreSQL,
  hosting, domain, SMTP, backups and monitoring are **not configured**.
- Wholesale portal, quotations, admin dashboard, accounting/CRM are
  later phases (F–J) per the authorization plan.

DEMO logins (development seed only): admin `09120000001`, sales
`09120000002` (passwords from `LOOMA_SEED_*` env, defaults documented in
seed), retail `09120000003/demo1234`, wholesale-pending
`09120000004/demo1234`.
