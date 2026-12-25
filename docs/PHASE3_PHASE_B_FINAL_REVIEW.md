# LOOMA Phase 3 — Phase B Final Review & Acceptance Gate

**PR #2 remains OPEN and unmerged against `main`. Phase C has NOT started.**
This review was run against the production build; four real defects found by
the screenshots below were fixed in `apps/web/` only (no brand asset touched).

## 1. The 45 vs 46 changed-files discrepancy

Both numbers are correct; they count different scopes:

| Scope | Files | Insertions |
|---|---|---|
| Phase B commit `e00bff6` alone (`aa8c753..e00bff6`) | 45 | +10,446 |
| Phase A commit `aa8c753` alone (`6215051..aa8c753`) | 1 | +192 |
| **PR #2 total** (`6215051..e00bff6`, = GitHub `changedFiles`) | **46** | **+10,638** |

My Phase B delivery message quoted “45 files”, i.e. the Phase B commit only.
GitHub counts the whole PR (both commits, no overlapping files). Corrected
here for the record.

## 2. Why Phase A commit `aa8c753` is in PR #2 — intentional

`aa8c753` (“Phase A: audit and implementation plan”, 1 file:
`docs/PHASE3_AUDIT_AND_IMPLEMENTATION_PLAN.md`) was committed on this session
branch **after** PR #1 had already merged (main received everything up to
`6215051` via merge commit `39fd81a`). It was therefore not on `main`, and
PR #2 — the first PR carrying Phase 3 work to `main` — is its first vehicle.
This is intentional and harmless: the audit/plan is the prerequisite record
for Phase B and belongs in the same reviewable history. PR #2 = audit (1 file)
+ foundation (45 files).

## 3. Live preview URL

**https://3000-ik0v6uf9p2segm99ux8bc.e2b.app**

(production build, `next start -H 0.0.0.0 -p 3000`; verified HTTP 200 on the
sandbox host. The `*.e2b.app` proxy resolves in your browser — it cannot be
reached from inside the sandbox, which is expected. The earlier guidelines
preview remains at https://8000-ik0v6uf9p2segm99ux8bc.e2b.app .)

## 4. Screenshots (`docs/phase-b-screenshots/`, production build, headless Chromium)

| Requested view | File | Size |
|---|---|---|
| Homepage above the fold (desktop 1440×900) | `desktop-1-above-fold.jpg` | 1440×900 |
| Homepage lower sections (collections/wholesale) | `desktop-2-collections-wholesale.jpg` | 1440×900 |
| Footer (desktop) | `desktop-3-footer.jpg` | element capture |
| Homepage full page (desktop) | `desktop-4-fullpage.jpg` | 1440×4373 |
| Mobile above fold, nav closed (390×844) | `mobile-1-above-fold-nav-closed.jpg` | 390×844 @2x |
| Mobile navigation open | `mobile-2-nav-open.jpg` | 390×844 @2x |
| Footer (mobile) | `mobile-3-footer.jpg` | element capture |

Note: in `desktop-4-fullpage.jpg` the sticky header repeats mid-page — a
capture-stitching artifact of `position: sticky` during full-page screenshots,
not a layout defect (see the viewport shots).

## 5. Verification results (browser-measured, production build)

- **RTL & typography** — `<html lang="fa" dir="rtl">`; body/H1 computed
  `font-family: "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif`;
  H1 weight 900. Persian copy renders correctly at all widths.
- **LTR isolation** — 7 `.ltr-id` elements (SKU/hex samples) compute
  `direction: ltr` + `unicode-bidi: isolate`; 19 `[dir="ltr"]` elements
  (Latin taglines, descriptor, logo lockups). Latin identifiers and English
  text render left-to-right inside RTL text.
- **Logo integrity** — structural signature (element/attribute/text sequence)
  of every inlined logo is **identical to its master file**: header & story →
  `LOOMA_Logo_Primary_Horizontal_v1.0.svg`, hero → `…_Stacked_Reversed…`,
  footer → `…_Reversed_Horizontal…`. Text anchors measure x=400 (`LOOMA`) /
  x=405 (`TEXTILES`) inside the 1200-wide viewBox, as authored.
- **Brand colors** — computed styles match the approved hexes exactly:
  body bg `rgb(244,239,230)` = `#F4EFE6`, text `rgb(26,29,28)` = `#1A1D1C`,
  topbar/footer `rgb(20,54,50)` = `#143632`, gold rule `rgb(196,155,75)` =
  `#C49B4B`. WCAG contrast: Charcoal/Ivory **14.83**, Ivory/Cypress **11.44**,
  Cypress/Ivory **11.44**, Stone/Ivory **5.15**, Cypress/Gold **5.07**,
  White/Cypress **13.10** (all ≥ 4.5 AA for text; gold used only for lines).
- **Mobile navigation** — toggle button 44×44 px; `aria-expanded` false→true
  on tap; panel opens with search + all 5 links (see mobile screenshots).
- **No fabricated content** — page-text scans found **0** prices (no `تومان`
  amounts), **0** phone numbers, **0** star ratings/`امتیاز`, **0** customer
  reviews. The word «موجودی» appears only in policy copy (“supplier stock is
  never shown as warehouse stock”, “no product/stock/price data in this
  version”). All 7 `<img>` elements are approved brand weave patterns —
  zero product photography, captioned as graphics on the page.

### Defects found by this review (fixed, `apps/web/` only)

1. **RTL SVG text anchoring broke the horizontal logos** — inside the RTL
   document, the masters’ `<text text-anchor="start">` inherited
   `direction: rtl`, laying “LOOMA” out to the *left* of its anchor
   (measured bbox x = −300 instead of 400); header/footer/story lockups were
   garbled. Fix: `dir="ltr"` on the logo wrapper + mapping the masters’
   font-family names to the served Variable families at render time
   (artwork bytes otherwise identical; verified by signature comparison).
2. **Hero outline CTA invisible** — conflicting Tailwind classes
   (`bg-white` from the outline variant vs `bg-transparent` override) left
   ivory text on white. Fix: dedicated `outlineLight` Button variant
   (+ regression test).
3. **DEMO badge on dark hero** had light-theme colors → new `onDark` tone.
4. **ESLint false positive** on Next-generated `next-env.d.ts` after routes
   types were generated → added to ESLint ignores (file is generated +
   gitignored by design).

## 6. Gates re-run (actual results)

```
npm run typecheck   → exit 0 (no output)
npm run lint        → exit 0 (no errors/warnings)
npm run test:run    → Test Files 4 passed (4) · Tests 10 passed (10)
npm run build       → Route / (Static) · First Load JS 103 kB · ✓ prerendered
```

## 7. Brand assets untouched

PR-scope diff for `assets/` and `exports/`: **0 files**. Guidelines HTML and
Phase-2 audit doc: untouched. This review modified only `apps/web/` code
(`logo.tsx`, `button.tsx`, `badge.tsx`, `page.tsx`, `eslint.config.mjs`,
button test) and added this report + screenshots under `docs/`.

## PR status

PR #2: **OPEN** (unmerged) — https://github.com/mohamadsre/looma/pull/2
Awaiting explicit owner approval. Phase C will not start before it.
