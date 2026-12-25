# LOOMA — Production Audit & Approval Checklist (Phase 2, v1.0)

> Scope: Phase 2 finalization of the approved Phase 1 identity (LOOMA / لوما,
> Cypress Green `#143632`, the Architectural wordmark, geometric L monogram and
> bilingual system). No naming or direction changes were made.
> Workflow followed (§11): inspect Phase 1 → gap audit → logo family →
> typography/graphic language → physical applications → digital applications →
> guidelines → this audit.

## 1. Deliverables by brief section

| Brief § | Deliverable | Files (editable SVG masters) |
|---|---|---|
| §2 Logo system | Primary / secondary / horizontal / vertical / Persian-only / Latin-only / bilingual / monogram / icon-only / light & dark / single-colour / small-size | `assets/brand/LOOMA_Logo_*` (23 files incl. sub-brand lockups), clearspace sheet, construction sheet, misuse sheet |
| §3 Typography | Display / heading / body / technical / spec / price-number system, RTL+LTR rules, licensing | `assets/graphic/LOOMA_Brand_Type_System_v1.0.svg`, `assets/brand/LOOMA_Brand_Type_Specimen_v1.0.svg` |
| §4 Graphic language | Textile grid, warp-and-weft pattern, separators, icon style, spec symbols, photo direction, cropping, spacing, radius | `assets/pattern/` (3), `assets/graphic/LOOMA_Graphic_Icon_Set_v1.0.svg`, `…_Design_Tokens_…`, `…_Photography_Direction_…` |
| §5 Packaging | Roll label, hangtag F/B, sample envelope, B2B folder, swatch card, sample box, carton, shipping sticker, packing slip, thank-you card F/B | `assets/print/` (sample/shipping subset) |
| §6 Corporate | Business card F/B, letterhead, envelope, official quotation, proforma invoice, product spec sheet, profile cover, wholesale catalog cover | `assets/print/` (corporate subset) |
| §7 Digital | Web header, homepage hero, product card, PDP, mobile header, mobile PDP, Instagram profile/post/story, LinkedIn cover/profile, digital catalog cover | `assets/digital/` (14 files) |
| §8 Architecture | LOOMA Fabric / Living / Atelier / Trade under one master brand | `assets/brand/LOOMA_Logo_Subbrand_*.svg` (4) + architecture sheet |
| §9 Guidelines | 13-chapter guideline | `docs/LOOMA_Brand_Guidelines_v1.0.html` |
| §10 Production | SVG masters (68), transparent PNG exports (44), PDF proof renders (24) | `exports/png/`, `exports/pdf/` via `tools/export_assets.py` |

**Totals: 68 SVG masters · 44 transparent PNGs (1800px) · 24 PDFs (8.8 MB total exports).**

## 2. Production specifications (print items)

Artboards are drawn at **exact trim size** (viewBox = mm × 10, real mm width/height).
Safe margins ≥10mm are honoured in layouts; colour is RGB in masters.

| Item | Trim size | Notes |
|---|---|---|
| Roll label A6 | 148×105mm | QR/barcode are visual placeholders — generate real codes |
| Hang tag F/B | 55×90mm | Gold monogram = foil (Spot) layer |
| Scarf sleeve | 340×130mm flat | Dashed lines = folds |
| Paper bag front | 320×400mm | Red elements are `data-guide` — remove at prepress |
| Sample envelope | 240×180mm | For 20×20cm swatches |
| Swatch card | 148×210mm | Fabric window: mount real swatch at production |
| B2B sample folder | 480×320mm flat | Front / spine / inside-back panels |
| Sample box + carton | 600×400mm / 900×600mm dielines | Confirm board/tuck construction with maker |
| Shipping sticker / packing slip / thank-you A6 | 100×150 / 148×210 / 148×105mm | Data placeholders |
| Business card F/B | 85×55mm | — |
| Letterhead / invoice / quotation / spec sheet / profile cover | A4 210×297mm | Spec sheet GSM/composition only when confirmed |
| Envelope DL / wholesale catalog cover | 220×110 / 297×210mm | — |
| Exhibition banner | 3000×1000mm | Large-format: 100–150dpi at final size is sufficient |

PDF proof renders are 220dpi JPEG-in-PDF at trim size (A4 verified:
595×842pt MediaBox). They are **proofs of the vector masters**, not prepress PDFs.

## 3. Remaining issues (must close before "production-ready" sign-off)

1. **Display font licence & weights:** Peyda files were supplied by the brand
   owner (Peyda-Regular, Peyda-Black) and placed in local `fonts/` (gitignored —
   commercial licence, not redistributed via git). All Persian text now references
   Peyda first, and exports have been re-rendered with the real Peyda
   (bold requests resolve to Peyda Black). Still open: (a) archive the licence
   document; (b) optionally supply Peyda Bold/Medium/SemiBold for finer weight
   matching in body/UI sizes; (c) outline text at prepress (see item 2).
2. **Vector prepress PDFs:** produce final PDFs in Illustrator/InDesign —
   text outlined, CMYK conversion, +3mm bleed on all print items, foil as a
   SpotGold separation. SVG masters in this repo are the editable source.
3. **Physical proofing:** one physical proof round on real stock (label PP/film,
   hangtag board, scarf sleeve board, folder/box board, carton) — foil,
   gold pattern areas and Cypress Green must be approved on material.
4. **Real product data:** replace every `[PLACEHOLDER]` / `[000,000]` / sample
   row (LM-FB-2418 etc.) with confirmed SKU, composition, width, GSM (only if
   lab-confirmed), colourway and LOT data from the ERP/spec source.
5. **Real QR/barcodes:** generate scannable codes (product-page QR on label/tag/
   swatch card; shipment barcode on sticker/carton) — current drawings are mocks.
6. **Photography:** shoot real product photography per
   `LOOMA_Photography_Direction_v1.0.svg` (4:5 PDP set, 1:1 social, 16:9 web,
   5s drape videos). Templates currently use the weave pattern as placeholder art.
7. **Legal/admin (from Phase 1 package):** trademark clearance/registration
   (classes 24/25/35/40), domain and social handles under company ownership,
   font licence receipts archived.
8. **Website build:** artboards in `assets/digital/` are design handoff;
   production build (HTML/CSS/JS) should consume the Phase 1 §6.1 CSS tokens.

## 4. Approval checklist (sign-off)

- [ ] Logo family v1.0 approved (primary, bilingual, stacked, monogram, favicon)
- [ ] Typography system approved; Peyda/Dana licence purchased & archived
- [ ] Colour palette approved after physical proof on stock
- [ ] Packaging set approved (label, tag, sleeve, bag, sample system, carton)
- [ ] Corporate set approved (card, letterhead, envelope, quotation, invoice, spec sheet)
- [ ] Digital templates approved (web header/hero/PDP/mobile, social, LinkedIn)
- [ ] Brand architecture (Fabric/Living/Atelier/Trade) approved
- [ ] Real product data + QR/barcodes inserted; zero `[PLACEHOLDER]` in print files
- [ ] Prepress PDFs (CMYK, outlined, +3mm bleed, foil Spot) produced from SVG masters
- [ ] Brand Guidelines v1.0 (HTML) + this audit reviewed by brand owner

**Auditor statement:** the identity system in this repository is complete and
internally consistent as editable vector masters with proof exports. It must
not be sent to industrial print until items 1–5 above are closed — the design
system is ready; the production closure steps are commercial/legal/prepress.
