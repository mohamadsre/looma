# LOOMA | لوما — Brand Identity System (Phase 2)

Complete, production-oriented brand identity system for **LOOMA TEXTILES**
(لوما، نساجی و پارچه), finalized from the approved Phase 1 direction:
Architectural LOOMA wordmark + geometric L monogram + bilingual Persian/Latin
system, Cypress Green `#143632` primary.

**68 editable SVG masters** + transparent PNG exports (44) + PDF proof renders
(24) + interactive Brand Guidelines (HTML).

```
assets/
├── brand/     Logo family, sub-brands, favicon, guide sheets      (23 files)
├── graphic/   Icon set, design tokens, photo direction, type system (4 files)
├── pattern/   Warp-and-weft weave: tile, full field, gold on Cypress (3 files)
├── print/     Packaging, corporate & shipping — real mm sizes      (24 files)
└── digital/   Web/mobile artboards, social templates, avatars      (14 files)
exports/       png/ (transparent, 1800px) · pdf/ (print proof renders, 220dpi)
docs/          LOOMA_Brand_Guidelines_v1.0.html · PRODUCTION_AUDIT_v1.0.md
tools/         generate_svg_assets.py (masters) · export_assets.py (PNG/PDF)
```

```bash
python3 tools/generate_svg_assets.py   # regenerate all 68 SVG masters
python3 tools/export_assets.py         # PNG + PDF exports (needs resvg-py, Pillow, img2pdf)
```

📖 **Brand Guidelines:** open `docs/LOOMA_Brand_Guidelines_v1.0.html`
(13 chapters: logo, colour, typography, graphic language, photography,
packaging, stationery, digital, labelling, architecture, misuse).

## Naming convention (mandatory)

```
LOOMA_[Category]_[Name]_v1.0.svg
e.g. LOOMA_Logo_Primary_Horizontal_v1.0.svg · LOOMA_Label_Roll_A6_v1.0.svg
```

Geometry/colour change = version bump; minor fix = `v1.1`. No file ships unversioned.

## Brand tokens

| Token | Value | Use |
|---|---|---|
| Cypress Green | `#143632` | Primary — dark surfaces, main button |
| Warm Ivory | `#F4EFE6` | Main background |
| Deep Charcoal | `#1A1D1C` | Body text |
| Stone Gray | `#626563` | Labels/metadata |
| Matte Gold | `#C49B4B` | Lines/icons only — never small text |

Fonts: **پیدا/دانا for all Persian text** (commercial licence — font files kept local in gitignored `fonts/`; Vazirmatn SIL OFL fallback) ·
Plus Jakarta Sans Latin (SIL OFL) · IBM Plex Mono technical/SKU (SIL OFL).
Fallbacks: Tahoma / Arial. Persian prose uses Persian digits; codes/prices use
tabular Latin digits isolated with `dir=ltr`.

## Inventory

### `assets/brand/` — logo family (23)
Primary horizontal / stacked, bilingual RTL, FA-only & Latin-only wordmarks,
reversed (ivory) horizontal & stacked, monogram L ×5 (Primary, Ivory, Gold =
foil layer, Black, White), optical favicon 512, clearspace & min-size sheet,
construction grid, misuse sheet (8 cases), colour palette sheet, type specimen,
**sub-brand lockups** LOOMA Fabric / Living / Atelier / Trade + architecture sheet.

### `assets/graphic/` — design system (4)
Technical icon set (12 icons: width, GSM, composition, lot, colour, quantity,
swatch, QC, care, SKU, shipping, QR) · design tokens (4px spacing, radius
4/8/10/12, 12-col grid) · photography direction & cropping rules ·
typography system table (weights, line-heights, fallbacks, licensing).

### `assets/pattern/` (3)
Weave tile 240×240 seamless · full field 1200×800 · gold-on-Cypress.

### `assets/print/` — real mm trim sizes, viewBox = mm × 10 (24)
Roll label A6 148×105 · hang tag F/B 55×90 · scarf sleeve 340×130 ·
paper bag front 320×400 · **sample envelope 240×180 · swatch card A5 ·
B2B sample folder 480×320 flat · sample box dieline · carton dieline ·
shipping sticker 100×150 · packing slip A5 · thank-you card F/B A6** ·
business card F/B 85×55 · letterhead A4 · envelope DL ·
**proforma invoice A4 (RTL) · official quotation A4 (tier pricing) ·
product specification sheet A4 · company profile cover ·
wholesale catalog cover 297×210** · exhibition banner 3000×1000.

### `assets/digital/` (14)
Instagram avatar 1080² · WhatsApp avatar 640² · LinkedIn profile 400² ·
LinkedIn cover 1128×191 (12% pattern) · Instagram post 1080² (4:5 image area) ·
Instagram story 1080×1920 · OG image 1200×630 ·
**web header 1440×120 · homepage hero 1440×760 · product card 500×680 ·
desktop PDP 1440×980 · mobile header 390×200 · mobile PDP 390×844 ·
digital catalog cover 1080×1350**.

### `exports/`
`png/` — transparent PNGs (1800px) for all brand/graphic/pattern/digital SVGs.
`pdf/` — print items as 220dpi proof PDFs at exact trim size (A4 = 595×842pt).

## ⚠️ Before industrial print (see docs/PRODUCTION_AUDIT_v1.0.md)

1. **Licence Peyda/Dana** — archive the licence; convert text to outlines at prepress and re-export if weights are added.
2. **Replace all sample data** (`LM-FB-2418`, `[PLACEHOLDER]`, `[000,000]`) and
   generate **real scannable QR/barcodes** (current ones are visual mocks).
3. **Prepress:** CMYK conversion, +3mm bleed, foil as SpotGold separation —
   PDFs in `exports/pdf/` are proof renders of the vector masters, not prepress.
4. **Physical proof** on real stock (label film, tag board, sleeve/folder/box
   board, carton) before any production run.
5. Shoot real product photography per the art-direction sheet (templates use
   the weave pattern as placeholder art).

Sign-off checklist: `docs/PRODUCTION_AUDIT_v1.0.md` §4.

---

## Phase 3 — E-commerce platform (in progress)

- `docs/PHASE3_AUDIT_AND_IMPLEMENTATION_PLAN.md` — repository audit, architecture, phased roadmap (Phases B–J).
- `apps/web/` — Next.js modular-monolith application. **Phase B** (foundation) adds the RTL Persian shell, approved brand-token design system, header/footer and UI primitives. Vazirmatn (SIL OFL) is the served Persian font per Decision D2; Peyda remains in design sources only until its webfont licence is obtained.
