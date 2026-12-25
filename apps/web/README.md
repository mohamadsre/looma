# LOOMA Web — Production E-commerce Platform

Phase 3 of LOOMA. **Phase B (this release): foundation** — Next.js + TypeScript
modular monolith, approved brand design-system integration, Persian RTL shell
(global header/footer, responsive navigation) and reusable UI primitives.

The approved brand assets stay in the repository root (`assets/`, `exports/`,
`docs/`). `scripts/sync-brand-assets.mjs` copies the masters into
`public/brand/` at dev/build/test time (generated, gitignored).

## Run locally

```bash
cd apps/web
npm install
npm run brand:sync   # also runs automatically before dev/build/test
npm run dev          # http://localhost:3000  (RTL Persian UI)
```

Copy `.env.example` to `.env.local` before wiring database/payment/SMS
(Phases E–I). **Never commit secrets.**

## Checks (must stay green)

```bash
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint (next/core-web-vitals + typescript)
npm run test:run     # Vitest + Testing Library
npm run build        # production build
```

## Architecture

```
src/
  app/            routes + RTL root layout (lang="fa" dir="rtl")
  components/
    ui/           Button, Container, Typography, Badge, Icons (primitives)
    layout/       Header (with mobile nav), Footer
    brand/        Logo (inlines the approved SVG masters — never redrawn)
  lib/            cn(), Persian formatting (Intl fa-IR), site constants
  modules/        catalog · inventory · suppliers · pricing · orders ·
                  customers · wholesale · admin  (see modules/README.md)
```

## Decisions applied in Phase B

- **D1:** single Next.js app (`apps/web`), modular monolith — no multi-package
  monorepo. PostgreSQL/Drizzle and Zod land with the first data flows (Phase E).
- **D2:** Vazirmatn (SIL OFL) is the served Persian web font; Plus Jakarta Sans
  for Latin; IBM Plex Mono for SKUs/technical labels. Peyda stays in design
  sources only until its commercial webfont licence is obtained.
- Tailwind CSS v4 theme tokens are the exact approved hexes from Brand
  Guidelines v1.0 (Cypress `#143632`, Warm Ivory `#F4EFE6`, Matte Gold
  `#C49B4B` — lines/icons only, never small text — Charcoal `#1A1D1C`,
  Stone `#626563`, hairline `#DDD6C8`, status colors).
- Payment and SMS providers are **interfaces only**, both `disabled` in
  `.env.example` until real contracts exist. No fake functionality.
- Homepage content in Phase B is a labelled demonstration preview: no product
  data, prices, stock or photos are fabricated. Pattern artwork is the
  approved brand weave, explicitly captioned as graphics, not photography.

## Next phases

C: homepage + catalog · D: PDP + filtering · E: cart/checkout/accounts ·
F: wholesale · G: inventory/suppliers/lots · H: admin ·
I: SEO/security · J: hardening + deployment docs.
See `../docs/PHASE3_AUDIT_AND_IMPLEMENTATION_PLAN.md`.
