#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
LOOMA | لوما — export pipeline (Phase 2, §10 Production Requirements)

Exports from the SVG masters in assets/:
  * exports/png/<same relative path>.png   — transparent PNGs (brand/graphic/
    pattern/digital), rendered at width 1800px.
  * exports/pdf/<same relative path>.pdf   — print items rendered at ~220dpi
    and embedded as JPEG in PDF (page size = trim size at that dpi).

Requirements: resvg_py, Pillow, img2pdf  (pip install resvg-py pillow img2pdf)
Fonts: set LOOMA_FONT_DIRS (os.pathsep-separated) or place .ttf files in a
local ./fonts directory. Without fonts, text falls back to system defaults.

IMPORTANT (honest production note):
  * PNG/PDF exports are only as good as the fonts available at export time.
    Production sign-off requires the licensed display fonts (Peyda/Dana)
    installed, text converted to outlines, real QR/barcode data, 3mm bleed
    added, and a physical CMYK proof — see docs/PRODUCTION_AUDIT_v1.0.md.
  * PDFs here are proof renders of the vector masters, not prepress PDFs.
"""
import io
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
OUT = ROOT / "exports"

PRINT_DPI = 220
PNG_WIDTH = 1800


def collect_fonts():
    dirs = []
    env = os.environ.get("LOOMA_FONT_DIRS", "")
    dirs += [d for d in env.split(os.pathsep) if d]
    dirs += ["/tmp/fonts/vaz", "/tmp/fonts/jakarta"]
    dirs += [str(ROOT / "fonts"), str(ROOT)]
    files = []
    for d in dirs:
        p = Path(d)
        if p.is_dir():
            files += sorted(str(x) for x in p.glob("*.ttf"))
    return files


def main():
    try:
        from resvg_py import svg_to_bytes
    except ImportError:
        sys.exit("resvg_py not installed — run: pip install resvg-py pillow img2pdf")
    try:
        from PIL import Image
        import img2pdf
    except ImportError:
        sys.exit("Pillow/img2pdf not installed — run: pip install pillow img2pdf")

    fonts = collect_fonts()
    kw = dict(font_files=fonts, font_family="Vazirmatn",
              sans_serif_family="Vazirmatn", serif_family="Vazirmatn",
              monospace_family="Vazirmatn", cursive_family="Vazirmatn")
    print(f"fonts: {len(fonts)} files")

    png_count = pdf_count = 0
    for svg in sorted(ASSETS.rglob("*.svg")):
        rel = svg.relative_to(ASSETS)
        if "print" in rel.parts:
            # ── print item → PDF (raster proof render at trim size) ──
            if svg.stat().st_size > 0 and rel.name.startswith("LOOMA_Exhibition"):
                png = svg_to_bytes(svg_path=str(svg), width=6000, dpi=96, **kw)
                dpi = 96
            elif rel.name.startswith(("LOOMA_Packaging_CartonBox", "LOOMA_Packaging_B2BSampleFolder",
                                      "LOOMA_Packaging_SampleBox")):
                png = svg_to_bytes(svg_path=str(svg), width=4200, dpi=96, **kw)
                dpi = 96
            else:
                png = svg_to_bytes(svg_path=str(svg), dpi=PRINT_DPI, **kw)
                dpi = PRINT_DPI
            im = Image.open(io.BytesIO(png)).convert("RGB")
            buf = io.BytesIO()
            im.save(buf, format="JPEG", quality=90, dpi=(dpi, dpi))
            out = OUT / "pdf" / rel.with_suffix(".pdf")
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(img2pdf.convert(buf.getvalue()))
            pdf_count += 1
        else:
            # ── digital/brand/graphic/pattern → transparent PNG ──
            png = svg_to_bytes(svg_path=str(svg), width=PNG_WIDTH, **kw)
            out = OUT / "png" / rel.with_suffix(".png")
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(png)
            png_count += 1
    print(f"exported {png_count} PNGs and {pdf_count} PDFs → {OUT}")


if __name__ == "__main__":
    main()
