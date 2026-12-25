# LOOMA Phase 3 — Phase B Delivery Report

**Phase B (foundation) complete.** Approved decisions D1 (single Next.js
modular monolith in `apps/web/`) and D2 (Vazirmatn served Persian font; Peyda
design-source only) are implemented. No payment/SMS functionality exists —
both stay behind disabled provider interfaces. No product data is fabricated:
the homepage is a labelled demonstration preview.

## 1. Completed functionality

- Next.js 15 (App Router) + React 19 + TypeScript app at `apps/web/`,
  Tailwind CSS v4, ESLint (flat config), Vitest + Testing Library.
- **Design tokens** from Brand Guidelines v1.0 as Tailwind `@theme` values —
  exact hexes: Cypress `#143632`, Warm Ivory `#F4EFE6`, Matte Gold `#C49B4B`
  (lines/icons only), Deep Charcoal `#1A1D1C`, Stone `#626563`, Hairline
  `#DDD6C8`, status `#1C6B4B` / `#9A6315` / `#A62C2B`.
- **Typography**: Vazirmatn Variable (Persian, SIL OFL, decision D2),
  Plus Jakarta Sans Variable (Latin), IBM Plex Mono (SKUs/technical labels,
  always `dir=ltr` + bidi-isolated via the `ltr-id` utility).
- **RTL-first layout**: `<html lang="fa" dir="rtl">`, Persian copy throughout,
  Latin identifiers rendered correctly inside RTL text.
- **Global header** (structure per approved `LOOMA_Web_Header` artboard):
  Cypress utility bar, brand lockup, primary nav, search field (functional
  search lands in Phase C — labelled), account/cart icon buttons (labelled,
  active in Phase E), mobile hamburger menu with panel.
- **Footer**: reversed approved lockup, quick links, services, honest
  contact section, dynamic Persian copyright year.
- **Brand assets**: `scripts/sync-brand-assets.mjs` copies the approved
  masters from repo-root `assets/` into `public/brand/` (generated +
  gitignored, runs automatically before dev/build/test). The `Logo`
  component inlines the unchanged SVG masters so served fonts apply.
- **UI primitives**: `Button` (4 variants × 3 sizes, anchor/button),
  `Container`, `Typography` (Eyebrow/Heading/Text), `Badge` (incl. DEMO),
  inline SVG `Icons` — no icon/font/logo redesign anywhere.
- **Homepage foundation preview**: hero with approved weave pattern and
  stacked lockup, trust strip, graphical collection teasers (explicitly
  captioned "graphics, not product photography", zero product/price/stock
  data), wholesale + samples teasers with honest phase captions, brand
  architecture chips, and a design-system proof section (swatches with exact
  hexes, type specimens, button showcase).
- **Module architecture** (`src/modules/`): catalog, inventory, suppliers,
  pricing, orders, customers, wholesale, admin — typed shells with the
  agreed domain types (selling units meter/roll/piece/sample, availability
  derivation statuses, order status machine, RBAC roles, integer-Toman rule).
- Persian formatting library (`Intl.NumberFormat('fa-IR')`): numbers,
  Toman amounts, quantities.
- `.env.example` documenting DATABASE_URL, PAYMENT_PROVIDER=disabled,
  SMS_PROVIDER=disabled, WhatsApp and Peyda-font placeholders. No secrets.

## 2. Verification results (all run, all green)

| Check | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | ✅ pass |
| Lint | `npm run lint` | ✅ pass (0 errors/warnings) |
| Tests | `npm run test:run` | ✅ **9/9 passed** (format ×3, Button ×3, Header ×2, Footer ×1) |
| Production build | `npm run build` | ✅ static `/`, First Load JS 103 kB |
| Live preview smoke test | `curl localhost:3000` | ✅ HTTP 200; verified `dir=rtl`, `lang=fa`, inlined logo SVGs, Vazirmatn CSS, DEMO badges, all sections |

Responsive behaviour is implemented with Tailwind breakpoints and the mobile
menu is covered by a component test. **Screenshots could not be captured in
this sandbox** (no browser binary; browser downloads are outside the allowed
network hosts) — the live preview is the review surface for desktop/tablet/
mobile widths.

## 3. Changed files

New application under `apps/web/` (32 source files):

- Config: `package.json`, `package-lock.json`, `next.config.ts`,
  `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`,
  `vitest.config.ts`, `vitest.setup.ts`, `.env.example`, `.gitignore`, `README.md`
- `scripts/sync-brand-assets.mjs`
- `src/app/{layout.tsx,page.tsx,globals.css}`
- `src/components/ui/{button,container,typography,badge,icons}.tsx` (+ Button test)
- `src/components/layout/{header,footer}.tsx` (+ tests)
- `src/components/brand/logo.tsx`
- `src/lib/{cn,format,site}.ts` (+ format test)
- `src/modules/{catalog,inventory,suppliers,pricing,orders,customers,wholesale,admin}/` + `modules/README.md`

Modified: root `README.md` (Phase 3 pointer). **No brand asset was modified,
renamed or deleted.** Generated folders (`node_modules/`, `.next/`,
`public/brand/`) are gitignored and not committed.

## 4. Database / API changes

None in Phase B (by design). Drizzle/PostgreSQL schema lands with the first
data flows (Phase E accounts/orders, Phase G inventory/suppliers) using
PGlite locally and PostgreSQL in production against one schema.

## 5. Known limitations

1. Search, account and cart controls are present but non-functional shells,
   clearly titled/labelled; they activate in Phases C/E.
2. No routing beyond `/` yet — nav anchors target homepage sections.
3. No screenshots (sandbox limitation above); visual review via live preview.
4. Peyda is not served (Decision D2) until a commercial webfont licence and
   licensed webfont files are supplied.
5. No reviews, prices, stock, phone numbers or social links are invented
   anywhere — by design there is no fabricated engagement content.

## 6. Run / deploy notes

```bash
cd apps/web
npm install
npm run dev        # or: npm run build && npm run start  (production)
```

Production hosting/domain is intentionally undecided (Decision D5 deferred);
the app is a standard Next.js deployment (`next build` + `next start`) and
needs only `NEXT_PUBLIC_SITE_URL` (and later `DATABASE_URL`) from env.

## 7. Next phase recommendation

**Phase C** — homepage completion per brief §4 (real sections replacing the
labelled teasers) and the product catalog: categories, product cards, search
with autocomplete, and the seed-data pipeline (labelled demo data only, real
photography slots — never placeholder-as-photo). Starts only after this
Phase B delivery is reviewed and explicitly approved.
