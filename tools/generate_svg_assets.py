#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
LOOMA | لوما — SVG brand asset generator (v1.0)

Regenerates every SVG under assets/ from the constants below.
Run:  python3 tools/generate_svg_assets.py

Conventions
-----------
* Naming: LOOMA_[Category]_[Name]_v1.0.svg  (see README.md)
* Print files carry real-mm width/height (viewBox is mm x 10).
* QR / barcodes drawn here are PLACEHOLDERS — replace with real codes
  before print. Product data (LM-FB-2418 etc.) is sample data.
* Text is live text (Peyda/Dana/Vazirmatn/Plus Jakarta Sans/IBM Plex Mono).
  Convert to outlines before sending to print.
"""
from pathlib import Path
from xml.sax.saxutils import escape as esc
import random

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets"
VER = "v1.0"

# ── Brand tokens (Phase 4 / 6.1) ──────────────────────────────────────────────
CY = "#143632"   # Cypress Green (primary)
CY_H = "#1C4A44"
CY_A = "#0E2A26"
IV = "#F4EFE6"   # Warm Ivory (bg)
IV_D = "#E9E0CB"
WH = "#FFFFFF"
CH = "#1A1D1C"   # Deep Charcoal (text)
ST = "#626563"   # Stone Gray (metadata)
GD = "#C49B4B"   # Matte Gold (lines/icons only, never small text)
HL = "#DDD6C8"   # Hairline
SU = "#1C6B4B"
WA = "#9A6315"
ER = "#A62C2B"

FA_D = "'Peyda','Dana','Vazirmatn',Tahoma,sans-serif"
FA_B = "'Vazirmatn',Tahoma,sans-serif"
LT_D = "'Plus Jakarta Sans','Vazirmatn',Arial,sans-serif"
MONO_F = "'IBM Plex Mono','Courier New',monospace"

# Monogram "L" — optical construction, 100x100 space (approved geometry)
MONO = [(11, 9, 10, 48), (11, 61, 16, 10), (11, 75, 10, 16),
        (31, 9, 10, 68), (45, 61, 44, 10), (25, 81, 64, 10)]
# Wider-gap optical variant for favicon / very small sizes (§6.7)
OPT = [(11, 9, 12, 42), (11, 56, 18, 12), (11, 74, 12, 18),
       (32, 9, 12, 66), (50, 56, 42, 12), (26, 80, 66, 12)]


def mono(x, y, s, fill, rects=MONO, extra=""):
    """Monogram group. (x,y)=origin of the 100-unit space, s=size in px."""
    k = s / 100.0
    rs = "".join(f'<rect x="{a}" y="{b}" width="{c}" height="{d}"/>' for a, b, c, d in rects)
    return f'<g transform="translate({x},{y}) scale({k:.4f})" fill="{fill}" {extra}>{rs}</g>'


def txt(x, y, s, content, fill=CH, font=FA_B, anchor="middle", weight=400, ls=None, extra=""):
    la = f' letter-spacing="{ls}"' if ls else ""
    return (f'<text x="{x}" y="{y}" font-family="{font}" font-size="{s}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}"{la} {extra}>{esc(content)}</text>')


def head(w, h, title, desc="", defs="", unit="", disp=None):
    if disp:
        wa = f' width="{disp[0]}{unit}" height="{disp[1]}{unit}"'
    elif unit:
        wa = f' width="{w}{unit}" height="{h}{unit}"'
    else:
        wa = ""
    d = f"<desc>{esc(desc)}</desc>" if desc else ""
    df = f"<defs>{defs}</defs>" if defs else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"{wa} '
            f'role="img" aria-label="{esc(title)}"><title>{esc(title)}</title>{d}{df}')


# ── Reusable lockups ──────────────────────────────────────────────────────────
def primary_lockup(mf, tf, af=GD):
    """1200x360 space: monogram left, LOOMA wordmark right (LTR lockup)."""
    return (
        mono(40, 40, 280, mf)
        + f'<rect x="360" y="70" width="4" height="220" fill="{af}"/>'
        + txt(400, 185, 150, "LOOMA", tf, LT_D, "start", 800, 18)
        + txt(405, 258, 44, "TEXTILES", af, LT_D, "start", 600, 28)
    )


def stacked_lockup(mf, tf, af=GD):
    """800x760 space: monogram over wordmark."""
    return (
        mono(250, 30, 300, mf)
        + txt(400, 525, 130, "LOOMA", tf, LT_D, "middle", 800, 22)
        + f'<rect x="310" y="560" width="180" height="4" fill="{af}"/>'
        + txt(400, 630, 40, "TEXTILES", af, LT_D, "middle", 600, 24)
    )


def bilingual_lockup(mf, tf, af=GD):
    """1400x380 space, RTL reading order: monogram right, لوما left of it."""
    return (
        mono(1080, 50, 280, mf)
        + f'<rect x="1016" y="80" width="4" height="220" fill="{af}"/>'
        + txt(968, 215, 165, "لوما", tf, FA_D, "end", 700)
        + txt(965, 288, 42, "LOOMA TEXTILES", af, LT_D, "end", 600, 10)
        + txt(965, 340, 33, "پارچه متری و طاقه‌ای · روسری ژاکارد", ST, FA_B, "end", 400)
    )


# ── Weave pattern ─────────────────────────────────────────────────────────────
def _weave_cells(ox, oy, cols, rows, vfill, hfill, hstroke="none", sw=1.5):
    """Basket-weave checkerboard: each 60px cell holds 3 parallel thread bars,
    alternating vertical/horizontal — reads as woven fabric at any tile size."""
    out = []
    for r in range(rows):
        for c in range(cols):
            cx, cy = ox + c * 60, oy + r * 60
            if (c + r) % 2 == 0:  # warp threads (vertical bars)
                for i in range(3):
                    out.append(f'<rect x="{cx+3+i*20}" y="{cy+3}" width="14" height="54" rx="5" fill="{vfill}"/>')
            else:                # weft threads (horizontal bars)
                st = f' stroke="{hstroke}" stroke-width="{sw}"' if hstroke != "none" else ""
                for i in range(3):
                    out.append(f'<rect x="{cx+3}" y="{cy+3+i*20}" width="54" height="14" rx="5" fill="{hfill}"{st}/>')
    return "".join(out)


def weave_def(pid, bg, vfill, hfill, hstroke="none"):
    bg_r = f'<rect width="120" height="120" fill="{bg}"/>' if bg else ""
    return (f'<pattern id="{pid}" width="120" height="120" patternUnits="userSpaceOnUse">'
            f'{bg_r}{_weave_cells(0, 0, 2, 2, vfill, hfill, hstroke)}</pattern>')


def qr_placeholder(x, y, s, seed=2418):
    """Deterministic faux-QR (NOT scannable — replace before print)."""
    n = 21
    cell = s / n
    rnd = random.Random(seed)
    finder_zones = lambda gx, gy: (gx < 8 and gy < 8) or (gx > 12 and gy < 8) or (gx < 8 and gy > 12)
    mods = []
    for gy in range(n):
        for gx in range(n):
            if finder_zones(gx, gy):
                continue
            if rnd.random() < 0.42:
                mods.append(f'<rect x="{x+gx*cell:.1f}" y="{y+gy*cell:.1f}" width="{cell:.1f}" height="{cell:.1f}" fill="{CY}"/>')
    finders = []
    for ox, oy in [(0, 0), (14, 0), (0, 14)]:
        fx, fy = x + ox * cell, y + oy * cell
        finders.append(f'<rect x="{fx:.1f}" y="{fy:.1f}" width="{7*cell:.1f}" height="{7*cell:.1f}" fill="{CY}"/>')
        finders.append(f'<rect x="{fx+cell:.1f}" y="{fy+cell:.1f}" width="{5*cell:.1f}" height="{5*cell:.1f}" fill="{WH}"/>')
        finders.append(f'<rect x="{fx+2*cell:.1f}" y="{fy+2*cell:.1f}" width="{3*cell:.1f}" height="{3*cell:.1f}" fill="{CY}"/>')
    return (f'<rect x="{x}" y="{y}" width="{s}" height="{s}" fill="{WH}" stroke="{HL}" stroke-width="2"/>'
            + "".join(mods) + "".join(finders))


def barcode(x, y, w, h, code, seed=7):
    rnd = random.Random(seed)
    widths = [rnd.randint(1, 4) for _ in range(46)]
    unit = w / sum(widths)
    bars, cx = [], x
    for i, bw in enumerate(widths):
        if i % 2 == 0:
            bars.append(f'<rect x="{cx:.1f}" y="{y}" width="{bw*unit:.1f}" height="{h}" fill="{CH}"/>')
        cx += bw * unit
    label = txt(x + w / 2, y + h + h * 0.42, h * 0.34, code, CH, MONO_F, "middle", 500, 2,
                'direction="ltr"')
    return "".join(bars) + label


FILES = {}
def add(rel, content):
    FILES[rel] = content + "</svg>\n"


# ══ BRAND / LOGOS ═════════════════════════════════════════════════════════════
B = "assets/brand"

add(f"{B}/LOOMA_Logo_Primary_Horizontal_{VER}.svg",
    head(1200, 360, "LOOMA — Primary horizontal logo",
         "Cypress monogram + LOOMA wordmark on transparent background. For light backgrounds.")
    + primary_lockup(CY, CY))

add(f"{B}/LOOMA_Logo_Primary_Stacked_{VER}.svg",
    head(800, 760, "LOOMA — Primary stacked logo",
         "Centered lockup for square/vertical placements on light backgrounds.")
    + stacked_lockup(CY, CY))

add(f"{B}/LOOMA_Logo_Bilingual_Horizontal_{VER}.svg",
    head(1400, 380, "لوما | LOOMA — Bilingual horizontal logo (RTL)",
         "Monogram right (RTL start), Persian wordmark, Latin descriptor below.")
    + bilingual_lockup(CY, CY))

add(f"{B}/LOOMA_Logo_Reversed_Horizontal_{VER}.svg",
    head(1200, 360, "LOOMA — Reversed horizontal logo (ivory)",
         "Ivory lockup for dark backgrounds (Cypress Green). Transparent background — place on dark surfaces only.")
    + primary_lockup(IV, IV))

add(f"{B}/LOOMA_Logo_Stacked_Reversed_{VER}.svg",
    head(800, 760, "LOOMA — Stacked reversed logo (ivory)",
         "Ivory stacked lockup for dark backgrounds.")
    + stacked_lockup(IV, IV))

add(f"{B}/LOOMA_Logo_Wordmark_LOOMA_{VER}.svg",
    head(900, 300, "LOOMA — Latin wordmark only",
         "LOOMA TEXTILES wordmark without monogram.")
    + txt(450, 150, 160, "LOOMA", CY, LT_D, "middle", 800, 26)
    + f'<rect x="330" y="185" width="240" height="4" fill="{GD}"/>'
    + txt(450, 248, 48, "TEXTILES", GD, LT_D, "middle", 600, 34))

add(f"{B}/LOOMA_Logo_Wordmark_FA_{VER}.svg",
    head(900, 300, "لوما — Persian wordmark only",
         "Persian wordmark لوما with Latin descriptor.")
    + txt(450, 165, 170, "لوما", CY, FA_D, "middle", 700)
    + txt(450, 250, 40, "LOOMA TEXTILES", GD, LT_D, "middle", 600, 16))

for name, fill, desc in [
    ("Primary", CY, "Cypress Green monogram on transparent background."),
    ("Ivory", IV, "Ivory monogram for dark backgrounds."),
    ("Gold", GD, "Matte Gold monogram — foil/emboss and premium accents."),
    ("Black", CH, "Single-colour charcoal monogram."),
    ("White", WH, "White monogram for dark backgrounds."),
]:
    add(f"{B}/LOOMA_Logo_Monogram_L_{name}_{VER}.svg",
        head(100, 100, f"LOOMA monogram L — {name}", desc) + mono(0, 0, 100, fill))

add(f"{B}/LOOMA_Favicon_{VER}.svg",
    head(512, 512, "LOOMA favicon — optical monogram on Cypress",
         "Wider-gap optical monogram, ivory on Cypress Green rounded square. "
         "Scales cleanly from 16px to 512px (Phase 6.7).")
    + f'<rect width="512" height="512" rx="96" fill="{CY}"/>'
    + mono(106, 66, 340, IV, OPT))

# ── Logo guide sheets ──────────────────────────────────────────────────────────
add(f"{B}/LOOMA_Logo_Clearspace_and_MinSize_{VER}.svg",
    head(1240, 860, "LOOMA logo — clearspace and minimum sizes",
         "Clearspace = x on all sides (x = monogram bar width). Minimum sizes for print and screen.")
    + f'<rect width="1240" height="860" fill="{WH}"/>'
    + txt(1190, 58, 40, "فضای امن و حداقل اندازه", CY, FA_D, "end", 700)
    + f'<g transform="translate(248,128) scale(0.62)">{primary_lockup(CY, CY)}</g>'
    + f'<rect x="178" y="78" width="884" height="312" fill="none" stroke="{ER}" stroke-width="2.5" stroke-dasharray="10 7"/>'
    + "".join(
        f'<rect x="{x}" y="{y}" width="34" height="34" fill="{ER}"/>'
        + txt(x + 17, y + 26, 22, "x", WH, LT_D, "middle", 700)
        for x, y in [(603, 61), (603, 373), (161, 217), (1045, 217)])
    + txt(620, 440, 30, "x = پهنای نوار اصلی مونوگرام — فضای امن از هر چهار طرف", ST, FA_B, "middle")
    + txt(1190, 545, 36, "حداقل اندازه‌ها", CY, FA_D, "end", 700)
    + f'<g transform="translate(60,580) scale(0.30)">{primary_lockup(CY, CY)}</g>'
    + txt(240, 730, 28, "چاپ: لوگوی افقی حداقل ۳۵ میلی‌متر", ST, FA_B, "middle")
    + f'<g transform="translate(500,600) scale(0.20)">{primary_lockup(CY, CY)}</g>'
    + txt(620, 730, 28, "دیجیتال: لوگوی افقی حداقل ۱۲۰ پیکسل", ST, FA_B, "middle")
    + mono(950, 575, 90, CY)
    + txt(995, 730, 28, "مونوگرام: چاپ ۸ · دیجیتال ۲۴", ST, FA_B, "middle")
    + txt(620, 800, 28, "کوچک‌تر از این اندازه‌ها فقط از «فاوآیکون» (نسخه اپتیکال) استفاده شود.", WA, FA_B, "middle", 600))

_wgrid = (f'<pattern id="grid" width="62" height="62" patternUnits="userSpaceOnUse">'
          f'<path d="M62 0H0V62" fill="none" stroke="#E7DFCB" stroke-width="1"/></pattern>')
_outline_rects = "".join(
    f'<rect x="{a}" y="{b}" width="{c}" height="{d}" fill="none" stroke="{GD}" stroke-width="0.35"/>'
    for a, b, c, d in MONO)
add(f"{B}/LOOMA_Logo_Construction_{VER}.svg",
    head(1000, 1000, "LOOMA monogram — construction grid",
         "Geometry built on unit u = main bar width (10 units in the 100-unit space). "
         "Dashed outline = optical bounding box.",
         defs=_wgrid)
    + f'<rect width="1000" height="1000" fill="url(#grid)"/>'
    + mono(190, 150, 620, CY)
    + f'<g transform="translate(190,150) scale(6.2)">{_outline_rects}</g>'
    + f'<rect x="258" y="206" width="484" height="508" fill="none" stroke="{ER}" stroke-width="2.5" stroke-dasharray="12 8"/>'
    + "".join(f'<line x1="{x}" y1="120" x2="{x}" y2="760" stroke="{ER}" stroke-width="1.5" stroke-dasharray="6 6"/>' for x in (258, 742))
    + f'<rect x="70" y="150" width="62" height="62" fill="{GD}"/>'
    + txt(101, 196, 34, "u", WH, LT_D, "middle", 700)
    + txt(500, 830, 34, "واحد u = پهنای نوار اصلی (۱۰ واحد از فضای ۱۰۰تایی)", CY, FA_D, "middle", 700)
    + txt(500, 885, 25, "همه نوارها روی شبکه ۱۰تایی ساخته شده‌اند؛ شکاف اپتیکال نسخه فاوآیکون ۵۰٪ بازتر است", ST, FA_B, "middle")
    + txt(500, 940, 28, "نسبت کلی مونوگرام در قاب نوری: 0.78 × 0.82", ST, MONO_F, "middle"))

_misuse_defs = (
    weave_def("busy", CY, GD, "#8A6D2F")
    + '<linearGradient id="bad" x1="0" y1="0" x2="1" y2="1">'
      '<stop offset="0" stop-color="#E14BD1"/><stop offset="1" stop-color="#4B6BE1"/></linearGradient>'
    + '<filter id="dsh" x="-60%" y="-60%" width="220%" height="220%">'
      '<feDropShadow dx="0" dy="10" stdDeviation="8" flood-color="#1A1D1C" flood-opacity="0.45"/></filter>'
    + '<clipPath id="cropc"><rect x="660" y="440" width="98" height="170"/></clipPath>')

def _cell(cx, cy, inner, caption):
    r = 74
    mx, my = cx + 92, cy + 42
    return (f'<rect x="{cx+6}" y="{cy+6}" width="288" height="288" rx="14" fill="{WH}" stroke="{HL}"/>'
            + inner(mx, my)
            + f'<circle cx="{mx+66}" cy="{my+66}" r="{r}" fill="none" stroke="{ER}" stroke-width="9"/>'
            + f'<line x1="{mx+14}" y1="{my+118}" x2="{mx+118}" y2="{my+14}" stroke="{ER}" stroke-width="9"/>'
            + txt(cx + 150, cy + 262, 29, caption, CH, FA_B, "middle", 600))

S = 132  # monogram size inside misuse cells
misuse_cells = [
    lambda x, y: f'<g transform="translate({x-20},{y+30}) scale(1.45,0.72)">{mono(0, 0, S, CY)}</g>',
    lambda x, y: f'<g transform="rotate(24 {x+S/2} {y+S/2})">{mono(x, y, S, CY)}</g>',
    lambda x, y: mono(x, y, S, "url(#bad)"),
    lambda x, y: mono(x, y, S, CY, extra='filter="url(#dsh)"'),
    lambda x, y: mono(x, y, S, "none", extra=f'stroke="{CY}" stroke-width="4"'),
    lambda x, y: (f'<rect x="{x-14}" y="{y-10}" width="160" height="160" fill="url(#busy)"/>'
                  + mono(x, y, S, GD)),
    lambda x, y: f'<g clip-path="url(#cropc)">{mono(x-40, y, S, CY)}</g>',
    lambda x, y: txt(x + S / 2, y + 92, 44, "LOOMA", CY, "cursive", "middle", 700),
]
misuse_caps = ["کشیدگی و فشردگی", "چرخش", "رنگ غیربرند", "سایه و جلوه سه‌بعدی",
               "دورخط به‌جای توپر", "پس‌زمینه شلوغ/کم‌کنتراست", "برش و کراپ ناقص", "تایپوگرافی جایگزین"]
_misuse_body = txt(1190, 60, 42, "استفاده‌های ممنوع لوگو", CY, FA_D, "end", 700)
for i, (fn, cap) in enumerate(zip(misuse_cells, misuse_caps)):
    cx, cy = 15 + (i % 4) * 305, 95 + (i // 4) * 320
    _misuse_body += _cell(cx, cy, fn, cap)
add(f"{B}/LOOMA_Logo_Misuse_{VER}.svg",
    head(1240, 760, "LOOMA logo — forbidden misuse examples",
         "Eight misuse cases; each crossed out in red (guide colour only).",
         defs=_misuse_defs)
    + f'<rect width="1240" height="760" fill="{IV}"/>'
    + _misuse_body)

add(f"{B}/LOOMA_Brand_Color_Palette_{VER}.svg",
    head(1240, 880, "LOOMA brand colour palette",
         "Core palette with sRGB values and approximate CMYK for print proofing. "
         "Gold is for lines/icons only — never small text.")
    + f'<rect width="1240" height="880" fill="{WH}"/>'
    + txt(1190, 62, 42, "پالت رنگ برند", CY, FA_D, "end", 700)
    + "".join(
        f'<rect x="{60+i*232}" y="100" width="212" height="210" rx="12" fill="{hx}"'
        + (f' stroke="{HL}"' if hx in (WH, IV) else "") + "/>"
        + txt(60 + i * 232 + 106, 352, 34, fa, CH, FA_B, "middle", 700)
        + txt(60 + i * 232 + 106, 392, 25, latin, GD, LT_D, "middle", 700)
        + txt(60 + i * 232 + 106, 428, 24, hx, CH, MONO_F, "middle")
        + txt(60 + i * 232 + 106, 460, 22, rgb, ST, MONO_F, "middle")
        + txt(60 + i * 232 + 106, 490, 22, cmyk, ST, MONO_F, "middle")
        for i, (fa, latin, hx, rgb, cmyk) in enumerate([
            ("سبز سرو", "Cypress Green", CY, "R20 G54 B50", "C36 M40 Y40 K67"),
            ("عاجی گرم", "Warm Ivory", IV, "R244 G239 B230", "C0 M2 Y6 K4"),
            ("زغال تیره", "Deep Charcoal", CH, "R26 G29 B28", "C10 M0 Y3 K89"),
            ("خاکستری سنگ", "Stone Gray", ST, "R98 G101 B99", "C3 M0 Y2 K60"),
            ("طلایی مات", "Matte Gold", GD, "R196 G155 B75", "C0 M21 Y62 K23"),
        ]))
    + txt(1190, 565, 36, "رنگ‌های وضعیت (فقط همراه با متن/آیکون، هرگز به‌تنهایی)", CY, FA_D, "end", 700)
    + "".join(
        f'<rect x="{x}" y="590" width="366" height="110" rx="12" fill="{hx}"/>'
        + txt(x + 183, 645, 32, fa, WH, FA_B, "middle", 700)
        + txt(x + 183, 683, 23, hx, WH, MONO_F, "middle")
        for x, hx, fa in [(60, ER, "خطا / ناموجود"), (437, WA, "هشدار لات — نیاز به تأیید"), (814, SU, "موجود / موفق")])
    + txt(620, 770, 30, "طلایی مات فقط برای خطوط، آیکون‌ها و دکمه روی سبز سرو — هرگز برای متن ریز", WA, FA_B, "middle", 600)
    + txt(620, 818, 28, "مقادیر چاپی تقریبی‌اند؛ رنگ نهایی فقط با پروف چاپ فیزیکی روی متریال واقعی تأیید می‌شود", ST, FA_B, "middle"))

add(f"{B}/LOOMA_Brand_Type_Specimen_{VER}.svg",
    head(1240, 1040, "LOOMA typography specimen",
         "Peyda/Dana display, Vazirmatn body (SIL OFL), Plus Jakarta Sans Latin (SIL OFL), "
         "IBM Plex Mono for SKUs. Commercial licences for Peyda/Dana must be purchased and archived.")
    + f'<rect width="1240" height="1040" fill="{WH}"/>'
    + txt(1190, 66, 42, "تایپوگرافی دوزبانه", CY, FA_D, "end", 700)
    + txt(1160, 190, 64, "لوما — پیش از دوخت، دقیق انتخاب کن", CY, FA_D, "end", 700)
    + txt(1160, 245, 27, "FA Display — Peyda / Dana (لایسنس تجاری لازم)", GD, LT_D, "end", 600)
    + txt(1160, 360, 44, "وزیرمتن — متن بدنه فارسی و شناسنامه فنی محصول", CH, FA_B, "end")
    + txt(1160, 420, 34, "پارچه متری و طاقه‌ای · روسری ژاکارد · تأمین عمده و سفارش تولید اختصاصی", ST, FA_B, "end")
    + txt(1160, 470, 30, "۱۲۳۴۵۶۷۸۹۰ — اعداد فارسی در متن، اعداد لاتین جدولی در قیمت", ST, FA_B, "end")
    + f'<line x1="80" y1="520" x2="1160" y2="520" stroke="{HL}"/>'
    + txt(80, 625, 92, "LOOMA TEXTILES", CY, LT_D, "start", 800, 6)
    + txt(80, 685, 30, "Plus Jakarta Sans (SIL OFL) — Latin display & UI", GD, LT_D, "start", 600)
    + txt(80, 770, 40, "Verified Specifications · Swatch Program · Wholesale", CH, LT_D, "start")
    + f'<line x1="80" y1="815" x2="1160" y2="815" stroke="{HL}"/>'
    + txt(80, 905, 52, "LM-FB-2418 · LOT L-1404-07 · 150 CM", CH, MONO_F, "start", 500)
    + txt(80, 960, 28, "IBM Plex Mono — SKU، شماره لات، بارکد و قیمت (همیشه dir=ltr)", ST, FA_B, "start")
    + txt(1160, 1010, 27, "پیش از چاپ نهایی، متن فونت‌ها باید به خطوط (Outline) تبدیل شود", WA, FA_B, "end", 600))


# ══ PATTERNS ═══════════════════════════════════════════════════════════════════
P = "assets/pattern"
add(f"{P}/LOOMA_Pattern_Weave_Tile_{VER}.svg",
    head(240, 240, "LOOMA weave pattern tile",
         "Seamless 240x240 woven tile (4x4 cells). Use as a pattern fill in other SVGs "
         "or tile it externally for packaging/textile prints.")
    + f'<rect width="240" height="240" fill="{IV}"/>'
    + _weave_cells(0, 0, 4, 4, CY, "#E4D7B8", CY, 2.5))

add(f"{P}/LOOMA_Pattern_Weave_Full_{VER}.svg",
    head(1200, 800, "LOOMA weave pattern — full field",
         "Full-field weave on Warm Ivory: Cypress warp, pale weft with Cypress keyline.",
         defs=weave_def("w", IV, CY, "#E4D7B8", CY))
    + f'<rect width="1200" height="800" fill="url(#w)"/>')

add(f"{P}/LOOMA_Pattern_Weave_GoldOnCypress_{VER}.svg",
    head(1200, 800, "LOOMA weave pattern — gold on Cypress",
         "Gold keyline weave on Cypress Green for premium dark applications (sleeves, boxes).",
         defs=weave_def("wg", CY, "#2A5A52", CY_H, GD))
    + f'<rect width="1200" height="800" fill="url(#wg)"/>')


# ══ PRINT ══════════════════════════════════════════════════════════════════════
PR = "assets/print"

def mm(w, h, title, desc="", defs=""):
    return head(w * 10, h * 10, title, desc, defs, unit="mm", disp=(w, h))

# Roll label A6 (148x105 mm landscape)
add(f"{PR}/LOOMA_Label_Roll_A6_{VER}.svg",
    mm(148, 105, "LOOMA roll label A6 — product passport",
       "148x105mm roll label (viewBox = mm x10). Sample data: LM-FB-2418. "
       "Replace QR/barcode placeholders and all [PLACEHOLDER] fields with real data before print.")
    + f'<rect width="1480" height="1050" fill="{IV}"/>'
    + f'<rect x="15" y="15" width="1450" height="130" fill="{CY}"/>'
    + mono(1335, 35, 90, IV)
    + txt(1305, 108, 62, "لوما", IV, FA_D, "end", 700)
    + txt(55, 100, 36, "LOOMA TEXTILES", GD, LT_D, "start", 700, 6)
    + f'<rect x="15" y="145" width="1450" height="5" fill="{GD}"/>'
    + f'<line x1="735" y1="185" x2="735" y2="955" stroke="{HL}" stroke-width="3"/>'
    + "".join(
        f'<line x1="770" y1="{y-58}" x2="1440" y2="{y-58}" stroke="{HL}" stroke-width="2"/>'
        + txt(1425, y, 38, lab, ST, FA_B, "end", 600)
        + (txt(760, y, 40, val, CH, MONO_F, "start", 500, 0, 'direction="ltr"') if latin
           else txt(1130, y, 40, val, CH, FA_B, "end", 400, None, 'direction="rtl"'))
        for y, lab, val, latin in [
            (258, "کد کالا", "LM-FB-2418", True),
            (343, "جنس", "کرپ مانتویی (نمونه)", False),
            (428, "رنگ", "سرمه‌ای", False),
            (513, "عرض مفید", "150 CM", True),
            (598, "گرماژ", "— تأیید نشده", False),
            (683, "ترکیب الیاف", "[PLACEHOLDER]", False),
            (768, "شماره لات", "L-1404-07", True),
            (853, "متراژ طاقه", "40 M", True),
        ])
    + qr_placeholder(115, 205, 295)
    + txt(262, 555, 32, "اسکن کنید — صفحه محصول", CY, FA_B, "middle", 600)
    + barcode(95, 630, 335, 105, "LM-FB-2418")
    + txt(262, 878, 31, "اختلاف لات محتمل است", WA, FA_B, "middle", 700)
    + txt(262, 922, 29, "پیش از برش تأیید کنید", WA, FA_B, "middle", 600)
    + f'<rect x="60" y="965" width="1360" height="4" fill="{GD}"/>'
    + txt(740, 1018, 26, "داده نمونه است؛ پیش از چاپ نهایی با شناسنامه واقعی محصول جایگزین شود.", ST, FA_B, "middle")
    + f'<rect x="15" y="15" width="1450" height="1020" fill="none" stroke="{CH}" stroke-width="3"/>')

# Hang tag front / back (55x90 mm)
def tag_hole():
    return (f'<circle cx="275" cy="62" r="26" fill="{WH}" stroke="{GD}" stroke-width="5"/>'
            f'<circle cx="275" cy="62" r="9" fill="{HL}"/>')

add(f"{PR}/LOOMA_Tag_Product_Front_{VER}.svg",
    mm(55, 90, "LOOMA product hang tag — front",
       "55x90mm hang tag front. Gold foil area = monogram. Replace sample data before print.",
       defs=weave_def("tg", IV, CY, "#E4D7B8", CY))
    + f'<rect width="550" height="900" fill="{IV}"/>'
    + f'<rect x="12" y="12" width="526" height="876" fill="none" stroke="{HL}" stroke-width="3"/>'
    + tag_hole()
    + mono(190, 145, 170, GD)
    + txt(275, 415, 86, "LOOMA", CY, LT_D, "middle", 800, 14)
    + txt(275, 468, 30, "TEXTILES", GD, LT_D, "middle", 600, 10)
    + f'<rect x="195" y="500" width="160" height="4" fill="{GD}"/>'
    + txt(275, 585, 40, "پارچه متری و طاقه‌ای", ST, FA_B, "middle")
    + f'<rect x="40" y="640" width="470" height="70" fill="url(#tg)"/>'
    + f'<rect x="12" y="730" width="526" height="158" fill="{CY}"/>'
    + txt(275, 808, 42, "روسری ژاکارد · پارچه متری", IV, FA_B, "middle", 600)
    + txt(275, 858, 24, "LOOMA TEXTILES", GD, LT_D, "middle", 600, 4))

_tag_rows = "".join(
    f'<line x1="40" y1="{y-46}" x2="510" y2="{y-46}" stroke="{HL}" stroke-width="2"/>'
    + txt(488, y, 33, lab, ST, FA_B, "end", 600)
    + (txt(65, y, 34, val, CH, MONO_F, "start", 500, 0, 'direction="ltr"') if latin
       else txt(265, y, 34, val, CH, FA_B, "start", 400, None, 'direction="rtl"'))
    for y, lab, val, latin in [
        (292, "کد کالا", "LM-FB-2418", True),
        (356, "جنس", "[نمونه]", False),
        (420, "رنگ", "سرمه‌ای", False),
        (484, "عرض مفید", "150 CM", True),
        (548, "گرماژ", "—", False),
        (612, "لات", "L-0000", True),
        (676, "قیمت", "[000,000]", True),
    ])
add(f"{PR}/LOOMA_Tag_Product_Back_{VER}.svg",
    mm(55, 90, "LOOMA product hang tag — back",
       "55x90mm hang tag back with product passport fields. QR placeholder must be replaced with a real code.")
    + f'<rect width="550" height="900" fill="{IV}"/>'
    + f'<rect x="12" y="12" width="526" height="876" fill="none" stroke="{HL}" stroke-width="3"/>'
    + tag_hole()
    + txt(275, 185, 46, "شناسنامه محصول", CY, FA_D, "middle", 700)
    + _tag_rows
    + txt(275, 735, 25, "راهنمای شستشو پس از تأیید محصول", ST, FA_B, "middle")
    + qr_placeholder(215, 760, 115))

# Scarf sleeve / belly band (340x130 mm flat)
add(f"{PR}/LOOMA_Packaging_ScarfSleeve_{VER}.svg",
    mm(340, 130, "LOOMA jacquard scarf sleeve",
       "340x130mm flat belly-band sleeve for jacquard scarf boxes. Dashed lines = fold guides (keep or remove at prepress).",
       defs=weave_def("sl", None, CY_H, "#205048", GD))
    + f'<rect width="3400" height="1300" fill="{CY}"/>'
    + f'<rect x="0" y="40" width="3400" height="110" fill="url(#sl)" opacity="0.55"/>'
    + f'<rect x="0" y="1150" width="3400" height="110" fill="url(#sl)" opacity="0.55"/>'
    + f'<line x1="0" y1="150" x2="3400" y2="150" stroke="{IV}" stroke-width="3" stroke-dasharray="24 16" opacity="0.6"/>'
    + f'<line x1="0" y1="1150" x2="3400" y2="1150" stroke="{IV}" stroke-width="3" stroke-dasharray="24 16" opacity="0.6"/>'
    + mono(1490, 190, 420, GD)
    + txt(1700, 800, 175, "LOOMA", IV, LT_D, "middle", 800, 26)
    + f'<rect x="1520" y="845" width="360" height="5" fill="{GD}"/>'
    + txt(1700, 965, 82, "روسری ژاکارد", IV, FA_B, "middle", 600)
    + txt(1700, 1050, 40, "JACQUARD SCARF", GD, LT_D, "middle", 600, 14))

# Paper bag front layout (320x400 mm, guides marked)
add(f"{PR}/LOOMA_Packaging_PaperBag_Front_{VER}.svg",
    mm(320, 400, "LOOMA paper shopping bag — front layout",
       "320x400mm front-panel layout. Dashed red elements are prepress guides, not print artwork.",
       defs=weave_def("bg2", None, CY, IV_D, GD))
    + f'<rect width="3200" height="4000" fill="{IV}"/>'
    + f'<rect x="0" y="3300" width="3200" height="700" fill="url(#bg2)" opacity="0.35"/>'
    + f'<g data-guide="guides-remove-at-prepress">'
      f'<line x1="150" y1="0" x2="150" y2="4000" stroke="{ER}" stroke-width="4" stroke-dasharray="30 20"/>'
      f'<line x1="3050" y1="0" x2="3050" y2="4000" stroke="{ER}" stroke-width="4" stroke-dasharray="30 20"/>'
      f'<line x1="0" y1="360" x2="3200" y2="360" stroke="{ER}" stroke-width="4" stroke-dasharray="30 20"/>'
      f'<path d="M1050 360 C1050 120 1450 120 1450 360" fill="none" stroke="{ER}" stroke-width="10"/>'
      f'<path d="M1750 360 C1750 120 2150 120 2150 360" fill="none" stroke="{ER}" stroke-width="10"/>'
      + txt(180, 90, 52, "guides — remove at prepress", ER, FA_B, "start", 400, None, 'direction="ltr"')
      + "</g>"
    + mono(1300, 850, 600, CY)
    + txt(1600, 1780, 250, "LOOMA", CY, LT_D, "middle", 800, 40)
    + txt(1600, 1950, 72, "TEXTILES", GD, LT_D, "middle", 600, 30)
    + f'<rect x="1350" y="2020" width="500" height="8" fill="{GD}"/>'
    + txt(1600, 2220, 95, "پیش از دوخت، دقیق انتخاب کن", ST, FA_B, "middle", 600)
    + txt(1600, 3800, 52, "www.domain.placeholder · [PLACEHOLDER]", ST, MONO_F, "middle", 400, 2, 'direction="ltr"'))

# Business cards (85x55 mm)
add(f"{PR}/LOOMA_Stationery_BusinessCard_Front_{VER}.svg",
    mm(85, 55, "LOOMA business card — front",
       "85x55mm, RTL: identity right, LTR contact block left. Replace all placeholders.")
    + f'<rect width="850" height="550" fill="{IV}"/>'
    + f'<rect x="818" y="0" width="32" height="550" fill="{GD}"/>'
    + mono(639, 55, 170, CY)
    + txt(800, 298, 46, "نام و نام خانوادگی", CY, FA_D, "end", 700)
    + txt(800, 350, 31, "[سمت سازمانی — PLACEHOLDER]", ST, FA_B, "end")
    + txt(800, 405, 28, "پارچه متری و طاقه‌ای · روسری ژاکارد", ST, FA_B, "end")
    + "".join(txt(55, y, 27, s, CH, MONO_F, "start", 400, 1, 'direction="ltr"')
              for y, s in [(408, "M +98 000 000 0000"), (452, "sales@domain.placeholder"),
                           (496, "www.domain.placeholder")])
    + txt(55, 536, 27, "@looma.textiles", GD, MONO_F, "start", 600, 1, 'direction="ltr"'))

add(f"{PR}/LOOMA_Stationery_BusinessCard_Back_{VER}.svg",
    mm(85, 55, "LOOMA business card — back",
       "85x55mm Cypress back with ivory monogram.")
    + f'<rect width="850" height="550" fill="{CY}"/>'
    + mono(275, 95, 300, IV)
    + txt(425, 475, 62, "LOOMA", IV, LT_D, "middle", 800, 14)
    + txt(425, 522, 27, "پیش از دوخت، دقیق انتخاب کن", "#D8CDB2", FA_B, "middle"))

# Letterhead A4
add(f"{PR}/LOOMA_Stationery_Letterhead_A4_{VER}.svg",
    mm(210, 297, "LOOMA letterhead A4",
       "210x297mm letterhead. Watermark monogram at 5% — body area intentionally blank for correspondence.")
    + f'<rect width="2100" height="2970" fill="{WH}"/>'
    + mono(1809, 100, 170, CY)
    + txt(1770, 195, 98, "لوما", CY, FA_D, "end", 700)
    + txt(1770, 258, 34, "LOOMA TEXTILES", GD, LT_D, "end", 600, 8)
    + "".join(txt(140, y, 31, s, ST, MONO_F, "start", 400, 1, 'direction="ltr"')
              for y, s in [(155, "+98 000 000 0000"), (208, "sales@domain.placeholder"),
                           (261, "www.domain.placeholder")])
    + f'<rect x="140" y="315" width="1820" height="5" fill="{GD}"/>'
    + mono(600, 1050, 900, CY, extra='fill-opacity="0.05"')
    + txt(1050, 1520, 37, "[متن نامه — در نرم‌افزار ویرایش جایگزین شود]", CH, FA_B, "middle")
    + f'<rect x="0" y="2820" width="2100" height="150" fill="{CY}"/>'
    + txt(1050, 2890, 34, "پارچه متری و طاقه‌ای · روسری ژاکارد · تأمین عمده و سفارش تولید", IV, FA_B, "middle")
    + txt(1050, 2945, 28, "+98 000 000 0000 · www.domain.placeholder", "#D8CDB2", MONO_F, "middle", 400, 1, 'direction="ltr"'))

# Envelope DL (220x110 mm)
add(f"{PR}/LOOMA_Stationery_Envelope_DL_{VER}.svg",
    mm(220, 110, "LOOMA envelope DL",
       "220x110mm DL envelope front. Sender address placeholder — insert real address after registration.")
    + f'<rect width="2200" height="1100" fill="{IV}"/>'
    + f'<polygon points="10,10 2190,10 1100,545" fill="#EFE7D3" stroke="{HL}" stroke-width="3"/>'
    + f'<line x1="10" y1="1090" x2="1100" y2="545" stroke="{HL}" stroke-width="3"/>'
    + f'<line x1="2190" y1="1090" x2="1100" y2="545" stroke="{HL}" stroke-width="3"/>'
    + txt(2140, 120, 38, "لوما | LOOMA TEXTILES", CY, FA_B, "end", 700)
    + txt(2140, 178, 30, "[نشانی فرستنده — PLACEHOLDER]", ST, FA_B, "end")
    + mono(1035, 680, 130, GD)
    + txt(1100, 950, 58, "LOOMA", CY, LT_D, "middle", 800, 14)
    + f'<rect x="900" y="1000" width="400" height="5" fill="{GD}"/>'
    + f'<rect x="10" y="10" width="2180" height="1080" fill="none" stroke="{HL}" stroke-width="3"/>')

# Proforma invoice A4 (Persian, RTL)
_inv_cols = [  # (fa label, width) right → left
    ("ردیف", 120), ("کد کالا", 300), ("نام پارچه", 380), ("رنگ", 220),
    ("لات", 240), ("متراژ (متر)", 140), ("قیمت واحد", 210), ("مبلغ", 210)]
_inv_x, _inv_hdr = 1960, []
for _lab, _w in _inv_cols:
    _inv_hdr.append((_inv_x - _w, _inv_x, _lab))
    _inv_x -= _w
_inv_rows = ""
_sample = ["۱", "LM-FB-2418", "کرپ مانتویی", "سرمه‌ای", "L-1404-07", "10.00", "[000,000]", "[0,000,000]"]
for r in range(8):
    ry = 870 + r * 92
    _inv_rows += f'<line x1="140" y1="{ry+92}" x2="1960" y2="{ry+92}" stroke="{HL}" stroke-width="2"/>'
    if r % 2 == 0:
        _inv_rows += f'<rect x="140" y="{ry}" width="1820" height="92" fill="#FBF8F1"/>'
    if r == 0:
        for (x0, x1, _), val in zip(_inv_hdr, _sample):
            latin = val.isascii()
            _inv_rows += txt((x0 + x1) / 2, ry + 60, 36,
                             val, CH, MONO_F if latin else FA_B, "middle", 500,
                             0 if latin else None, 'direction="ltr"' if latin else 'direction="rtl"')
_inv_hdr_svg = f'<rect x="140" y="780" width="1820" height="90" fill="{CY}"/>'
for x0, x1, lab in _inv_hdr:
    _inv_hdr_svg += txt((x0 + x1) / 2, 840, 37, lab, IV, FA_B, "middle", 700)
    _inv_hdr_svg += f'<line x1="{x0}" y1="780" x2="{x0}" y2="870" stroke="{CY_H}" stroke-width="2"/>'

add(f"{PR}/LOOMA_Invoice_Proforma_A4_{VER}.svg",
    mm(210, 297, "LOOMA proforma invoice A4",
       "Persian RTL proforma invoice, 210x297mm. Row 1 is sample data — "
       "replace every [PLACEHOLDER]/[000,000] field and remove the sample row before issue.")
    + f'<rect width="2100" height="2970" fill="{WH}"/>'
    + mono(1780, 100, 180, CY)
    + txt(1740, 205, 105, "لوما", CY, FA_D, "end", 700)
    + txt(1740, 268, 35, "LOOMA TEXTILES", GD, LT_D, "end", 600, 8)
    + txt(140, 200, 92, "پیش‌فاکتور", CY, FA_D, "start", 700)
    + txt(140, 262, 34, "PROFORMA INVOICE", ST, LT_D, "start", 600, 6)
    + f'<rect x="140" y="320" width="1820" height="5" fill="{GD}"/>'
    + f'<rect x="1050" y="365" width="910" height="255" fill="#FBF8F1" stroke="{HL}" stroke-width="2"/>'
    + txt(1930, 425, 36, "خریدار", GD, FA_B, "end", 700)
    + "".join(txt(1930, y, 36, s, CH, FA_B, "end", 400, None, 'direction="rtl"')
              for y, s in [(490, "شرکت / شخص: [PLACEHOLDER]"), (548, "رابط: [PLACEHOLDER]"),
                           (606, "تلفن: [PLACEHOLDER]")])
    + f'<rect x="140" y="365" width="910" height="255" fill="#FBF8F1" stroke="{HL}" stroke-width="2"/>'
    + txt(1020, 425, 36, "فروشنده", GD, FA_B, "end", 700)
    + "".join(txt(1020, y, 36, s, CH, FA_B, "end", 400, None, 'direction="rtl"')
              for y, s in [(490, "لوما | LOOMA TEXTILES"), (548, "تلفن: [PLACEHOLDER]"),
                           (606, "نشانی: [PLACEHOLDER پس از ثبت محل]")])
    + txt(1960, 700, 38, "شماره: ", CY, FA_B, "end", 700)
    + txt(1735, 700, 38, "LOOMA-INV-0000", CH, MONO_F, "end", 500, 0, 'direction="ltr"')
    + txt(1050, 700, 38, "تاریخ: [PLACEHOLDER] · اعتبار تا: [PLACEHOLDER] روز", CH, FA_B, "end", 500)
    + _inv_hdr_svg + _inv_rows
    + f'<rect x="140" y="780" width="1820" height="{92*8+90}" fill="none" stroke="{HL}" stroke-width="2"/>'
    + f'<rect x="140" y="1665" width="640" height="340" fill="#FBF8F1" stroke="{HL}" stroke-width="2"/>'
    + "".join(txt(750, y, 38, s, CH, FA_B, "end", w)
              for y, s, w in [(1745, "جمع جزء: [000,000]", 400), (1815, "تخفیف عمده: [000,000]", 400),
                              (1885, "حمل: [000,000]", 400)])
    + f'<line x1="170" y1="1925" x2="750" y2="1925" stroke="{HL}" stroke-width="2"/>'
    + txt(750, 1985, 42, "قابل پرداخت: [0,000,000] تومان", CY, FA_B, "end", 700)
    + txt(1930, 1745, 38, "شرایط:", CY, FA_B, "end", 700)
    + "".join(txt(1930, y, 36, n, GD, FA_B, "end", 700, None, 'direction="rtl"')
              + txt(1860, y, 36, s, CH, FA_B, "end", 400, None, 'direction="rtl"')
              for y, n, s in [(1810, "۱)", "ردیف اول نمونه قالب است — با اقلام واقعی جایگزین شود"),
                              (1875, "۲)", "پیش از برش، لات و رنگ با نمونه تأیید شود (اختلاف لات محتمل است)"),
                              (1940, "۳)", "هزینه نمونه ۲۰×۲۰ در سفارش اول کسر می‌شود"),
                              (2005, "۴)", "زمان تحویل پس از تأیید پیش‌فاکتور اعلام می‌شود")])
    + f'<rect x="1050" y="2130" width="910" height="300" fill="none" stroke="{HL}" stroke-width="2"/>'
    + txt(1930, 2200, 36, "مهر و امضای خریدار", ST, FA_B, "end", 600)
    + f'<rect x="140" y="2130" width="910" height="300" fill="none" stroke="{HL}" stroke-width="2"/>'
    + txt(1020, 2200, 36, "امضای فروشنده", ST, FA_B, "end", 600)
    + f'<rect x="0" y="2820" width="2100" height="150" fill="{CY}"/>'
    + txt(1050, 2892, 34, "لوما | LOOMA TEXTILES — پارچه متری و طاقه‌ای · روسری ژاکارد", IV, FA_B, "middle")
    + txt(1050, 2948, 28, "+98 000 000 0000 · www.domain.placeholder", "#D8CDB2", MONO_F, "middle", 400, 1, 'direction="ltr"'))

# Exhibition banner (3m x 1m)
add(f"{PR}/LOOMA_Exhibition_Banner_{VER}.svg",
    head(3000, 1000, "LOOMA exhibition banner 3m x 1m",
         "3000x1000mm back-wall banner. Gold wavelength strip on dark Cypress.",
         defs=weave_def("ex", None, GD, "#8A6D2F"), unit="mm")
    + f'<rect width="3000" height="1000" fill="{CY}"/>'
    + f'<rect x="0" y="0" width="220" height="1000" fill="url(#ex)" opacity="0.5"/>'
    + f'<rect x="2780" y="0" width="220" height="1000" fill="url(#ex)" opacity="0.5"/>'
    + mono(1370, 80, 260, GD)
    + txt(1500, 560, 230, "LOOMA", IV, LT_D, "middle", 800, 34)
    + f'<rect x="1280" y="610" width="440" height="8" fill="{GD}"/>'
    + txt(1500, 740, 92, "پیش از دوخت، دقیق انتخاب کن", IV, FA_B, "middle", 600)
    + txt(1500, 845, 46, "STANDARDIZED TEXTILE SUPPLY", GD, LT_D, "middle", 600, 12))


# ══ DIGITAL ════════════════════════════════════════════════════════════════════
D = "assets/digital"

def avatar(w, title, desc):
    c = w / 2
    return (head(w, w, title, desc)
            + f'<rect width="{w}" height="{w}" fill="{CY}"/>'
            + f'<circle cx="{c}" cy="{c}" r="{c*0.87:.0f}" fill="none" stroke="{GD}" stroke-width="{w*0.006:.1f}"/>'
            + mono(c - w * 0.26, c - w * 0.26, w * 0.52, IV, OPT))

add(f"{D}/LOOMA_Social_Instagram_Avatar_{VER}.svg",
    avatar(1080, "LOOMA Instagram avatar",
           "1080x1080. Optical monogram centred inside a gold ring — safe inside the circular crop."))
add(f"{D}/LOOMA_Social_WhatsApp_Avatar_{VER}.svg",
    avatar(640, "LOOMA WhatsApp Business avatar",
           "640x640 WhatsApp Business profile image."))
add(f"{D}/LOOMA_Social_LinkedIn_Profile_{VER}.svg",
    avatar(400, "LOOMA LinkedIn company logo",
           "400x400 LinkedIn company profile image."))

# LinkedIn cover 1128x191 (Phase 6.5)
add(f"{D}/LOOMA_Social_LinkedIn_Cover_{VER}.svg",
    head(1128, 191, "LOOMA LinkedIn cover 1128x191",
         "Cypress field, ivory bilingual lockup at right (RTL start), weave pattern at 12% opacity on the left.",
         defs=weave_def("li", None, GD, GD))
    + f'<rect width="1128" height="191" fill="{CY}"/>'
    + f'<rect x="0" y="0" width="430" height="191" fill="url(#li)" opacity="0.12"/>'
    + mono(985, 38, 115, IV)
    + txt(955, 102, 54, "LOOMA", IV, LT_D, "end", 800, 8)
    + txt(955, 140, 21, "TEXTILES", GD, LT_D, "end", 600, 6)
    + txt(40, 100, 27, "Standardized Textile Supply", IV, LT_D, "start", 600, 1, 'direction="ltr"')
    + txt(40, 140, 27, "تأمین استاندارد منسوجات", "#D8CDB2", FA_B, "start", 400, None, 'direction="rtl"'))

# Instagram post template 1080x1080
add(f"{D}/LOOMA_Social_Instagram_Post_Template_{VER}.svg",
    head(1080, 1080, "LOOMA Instagram post template 1080x1080",
         "Product post: portrait image area (4:5 crop guide inside), Cypress caption band, SKU in mono. "
         "Replace image area, headline and handle placeholder before publishing.",
         defs=weave_def("ip", None, CY, "#E4D7B8", CY))
    + f'<rect width="1080" height="1080" fill="{IV}"/>'
    + mono(940, 36, 92, CY)
    + txt(920, 108, 34, "LOOMA TEXTILES", CY, LT_D, "end", 700, 4)
    + txt(45, 100, 31, "پارچه متری و طاقه‌ای", ST, FA_B, "start")
    + f'<rect x="240" y="185" width="600" height="650" fill="{IV_D}" stroke="{HL}" stroke-width="3"/>'
    + f'<rect x="240" y="185" width="600" height="650" fill="url(#ip)" opacity="0.30"/>'
    + mono(450, 380, 180, CY, extra='fill-opacity="0.22"')
    + txt(540, 640, 44, "تصویر محصول", CY, FA_D, "middle", 700)
    + txt(540, 695, 28, "نسبت پیشنهادی تصویر: ۴:۵", ST, FA_B, "middle")
    + f'<rect x="0" y="872" width="1080" height="8" fill="{GD}"/>'
    + f'<rect x="0" y="880" width="1080" height="200" fill="{CY}"/>'
    + txt(1015, 972, 52, "نام پارچه — رنگ", IV, FA_B, "end", 700)
    + txt(1015, 1032, 31, "شناسنامه فنی · نمونه ۲۰×۲۰ · کد ثابت", "#D8CDB2", FA_B, "end")
    + txt(60, 1032, 30, "LM-FB-0000", GD, MONO_F, "start", 500, 1, 'direction="ltr"')
    + txt(60, 972, 28, "[@looma.textiles]", "#D8CDB2", MONO_F, "start", 400, 1, 'direction="ltr"'))

# Instagram story template 1080x1920
add(f"{D}/LOOMA_Social_Instagram_Story_Template_{VER}.svg",
    head(1080, 1920, "LOOMA Instagram story template 1080x1920",
         "Story: Cypress field, ivory media card, gold CTA pill. Keep text inside the safe zone "
         "(avoid top 250px and bottom 340px for platform UI).",
         defs=weave_def("st", None, GD, GD))
    + f'<rect width="1080" height="1920" fill="{CY}"/>'
    + f'<rect x="0" y="1520" width="1080" height="400" fill="url(#st)" opacity="0.14"/>'
    + mono(470, 90, 140, IV)
    + txt(540, 310, 64, "LOOMA", IV, LT_D, "middle", 800, 10)
    + f'<rect x="465" y="345" width="150" height="4" fill="{GD}"/>'
    + txt(540, 470, 72, "تیتر استوری", IV, FA_D, "middle", 700)
    + f'<rect x="140" y="540" width="800" height="810" rx="36" fill="{IV}"/>'
    + mono(435, 800, 210, CY, extra='fill-opacity="0.18"')
    + txt(540, 1075, 42, "تصویر / ویدئوی محصول", CY, FA_B, "middle", 600)
    + txt(540, 1130, 28, "ویدئوی ۵ ثانیه‌ای افتادگی پارچه", ST, FA_B, "middle")
    + f'<rect x="195" y="1420" width="690" height="115" rx="57" fill="{GD}"/>'
    + txt(540, 1492, 44, "برای سفارش نمونه پیام دهید", CY_A, FA_B, "middle", 700)
    + txt(540, 1760, 30, "[@looma.textiles — PLACEHOLDER]", "#D8CDB2", MONO_F, "middle", 400, 1, 'direction="ltr"'))

# Web OG image 1200x630
add(f"{D}/LOOMA_Web_OG_Image_{VER}.svg",
    head(1200, 630, "LOOMA Open Graph image 1200x630",
         "Social-share preview: Cypress panel with reversed lockup at right (RTL start), campaign line at left.",
         defs=weave_def("og", None, CY, "#E4D7B8", CY))
    + f'<rect width="1200" height="630" fill="{IV}"/>'
    + f'<rect x="760" width="440" height="630" fill="{CY}"/>'
    + f'<rect x="0" y="0" width="90" height="630" fill="url(#og)" opacity="0.35"/>'
    + mono(870, 105, 220, IV)
    + txt(980, 432, 84, "LOOMA", IV, LT_D, "middle", 800, 12)
    + txt(980, 492, 30, "TEXTILES", GD, LT_D, "middle", 600, 10)
    + txt(718, 228, 66, "پیش از دوخت،", CY, FA_D, "end", 700)
    + txt(718, 312, 66, "دقیق انتخاب کن", CY, FA_D, "end", 700)
    + txt(718, 388, 38, "تأمین استاندارد منسوجات", ST, FA_B, "end")
    + f'<rect x="568" y="425" width="150" height="5" fill="{GD}"/>'
    + txt(718, 485, 26, "STANDARDIZED TEXTILE SUPPLY", GD, LT_D, "end", 600, 3)
    + txt(718, 570, 26, "نمونه ۲۰×۲۰ · کد ثابت · شناسنامه فنی شفاف", ST, FA_B, "end"))


def main():
    for rel, content in FILES.items():
        path = OUT / Path(rel).relative_to("assets")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
    print(f"Wrote {len(FILES)} SVG files under {OUT}")


if __name__ == "__main__":
    main()
