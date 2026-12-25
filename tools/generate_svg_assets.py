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
FA_B = "'Peyda','Dana','Vazirmatn',Tahoma,sans-serif"
LT_D = "'Plus Jakarta Sans','Peyda','Dana','Vazirmatn',Arial,sans-serif"
MONO_F = "'IBM Plex Mono','Peyda','Courier New',monospace"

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
         "Peyda/Dana for all Persian text (commercial licence required), Vazirmatn fallback (SIL OFL), Plus Jakarta Sans Latin (SIL OFL), "
         "IBM Plex Mono for SKUs. Commercial licences for Peyda/Dana must be purchased and archived.")
    + f'<rect width="1240" height="1040" fill="{WH}"/>'
    + txt(1190, 66, 42, "تایپوگرافی دوزبانه", CY, FA_D, "end", 700)
    + txt(1160, 190, 64, "لوما — پیش از دوخت، دقیق انتخاب کن", CY, FA_D, "end", 700)
    + txt(1160, 245, 27, "FA Display — Peyda / Dana (لایسنس تجاری لازم)", GD, LT_D, "end", 600)
    + txt(1160, 360, 44, "پیدا — متن بدنه فارسی و شناسنامه فنی محصول", CH, FA_B, "end")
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


# ══ PHASE 2 — BRAND ARCHITECTURE (master brand LOOMA + divisions) ════════════
def subbrand_lockup(division):
    """1200x300 space: monogram + LOOMA + division word (gold caps)."""
    return (
        mono(40, 60, 180, CY)
        + f'<rect x="262" y="85" width="4" height="130" fill="{GD}"/>'
        + txt(300, 150, 88, "LOOMA", CY, LT_D, "start", 800, 16)
        + txt(305, 222, 46, division, GD, LT_D, "start", 600, 12)
    )


for _div in ["FABRIC", "LIVING", "ATELIER", "TRADE"]:
    add(f"{B}/LOOMA_Logo_Subbrand_{_div.title()}_{VER}.svg",
        head(1200, 300, f"LOOMA {_div.title()} — sub-brand lockup",
             f"Master-brand lockup for the LOOMA {_div} division. Divisions are extensions of LOOMA, not independent brands.")
        + subbrand_lockup(_div))

_arch_rows = ""
for _i, _div in enumerate(["FABRIC", "LIVING", "ATELIER", "TRADE"]):
    _y = 150 + _i * 205
    _arch_rows += (f'<g transform="translate(200,{_y}) scale(0.7)">{subbrand_lockup(_div)}</g>'
                   + (f'<line x1="80" y1="{_y+185}" x2="1160" y2="{_y+185}" stroke="{HL}" stroke-width="2"/>' if _i < 3 else ""))
add(f"{B}/LOOMA_Brand_Architecture_Sheet_{VER}.svg",
    head(1240, 1070, "LOOMA brand architecture — master brand and divisions",
         "One master brand (LOOMA) with four divisions: Fabric, Living, Atelier, Trade. "
         "Divisions share the monogram, wordmark, colours and typography; only the gold descriptor word changes.")
    + f'<rect width="1240" height="1070" fill="{WH}"/>'
    + txt(1190, 74, 44, "معماری برند — یک مستربرند، چهار بخش", CY, FA_D, "end", 700)
    + _arch_rows
    + txt(620, 972, 27, "Fabric: پارچه متری و طاقه‌ای · Living: پرده و دکوراسیون", ST, FA_B, "middle")
    + txt(620, 1022, 27, "Atelier: تولید اختصاصی و ژاکارد · Trade: فروش عمده و سازمانی", ST, FA_B, "middle"))

# ══ PHASE 2 — GRAPHIC DESIGN SYSTEM ══════════════════════════════════════════
G = "assets/graphic"
def _ic(inner):
    return f'<g fill="none" stroke="{CY}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">{inner}</g>'

def _icon(kind, cx, cy):
    x, y = cx, cy
    if kind == "width":
        inner = f'<line x1="{x-58}" y1="{y}" x2="{x+58}" y2="{y}"/><line x1="{x-58}" y1="{y-20}" x2="{x-58}" y2="{y+20}"/><line x1="{x+58}" y1="{y-20}" x2="{x+58}" y2="{y+20}"/><path d="M{x-44} {y} l14 -11 M{x-44} {y} l14 11 M{x+44} {y} l-14 -11 M{x+44} {y} l-14 11"/>'
    elif kind == "gsm":
        inner = "".join(f'<rect x="{x-44}" y="{y-42+i*29}" width="88" height="26" rx="8"/>' for i in range(3))
    elif kind == "composition":
        inner = f'<circle cx="{x}" cy="{y-26}" r="24"/><circle cx="{x-28}" cy="{y+20}" r="24"/><circle cx="{x+28}" cy="{y+20}" r="24"/>'
    elif kind == "lot":
        inner = f'<path d="M{x-48} {y-32} L{x+12} {y-32} L{x+48} {y} L{x+12} {y+32} L{x-48} {y+32} Z"/><circle cx="{x-30}" cy="{y}" r="7" fill="{GD}" stroke="none"/>'
    elif kind == "color":
        inner = f'<path d="M{x} {y-52} C{x+20} {y-20} {x+34} {y-4} {x+34} {y+16} a34 34 0 1 1 -68 0 C{x-34} {y-4} {x-20} {y-20} {x} {y-52} Z"/>'
    elif kind == "quantity":
        inner = f'<circle cx="{x-14}" cy="{y}" r="42"/><circle cx="{x-14}" cy="{y}" r="15"/><line x1="{x-52}" y1="{y}" x2="{x+58}" y2="{y}"/>'
    elif kind == "swatch":
        inner = f'<rect x="{x-50}" y="{y-36}" width="100" height="72" rx="8"/><line x1="{x-22}" y1="{y-36}" x2="{x-22}" y2="{y+36}"/><line x1="{x+6}" y1="{y-36}" x2="{x+6}" y2="{y+36}"/><path d="M{x+50} {y+12} L{x+24} {y+36} L{x+50} {y+36} Z" fill="{GD}" stroke="none"/>'
    elif kind == "qc":
        inner = f'<path d="M{x} {y-52} L{x+44} {y-38} V{y+6} C{x+44} {y+32} {x+22} {y+46} {x} {y+56} C{x-22} {y+46} {x-44} {y+32} {x-44} {y+6} V{y-38} Z"/><path d="M{x-20} {y} l14 14 l26 -30" stroke="{GD}"/>'
    elif kind == "care":
        inner = f'<path d="M{x-52} {y-8} L{x+52} {y-8} L{x+38} {y+36} L{x-38} {y+36} Z"/><path d="M{x-34} {y-28} q17 -13 34 0 t34 0" stroke="{GD}"/>'
    elif kind == "sku":
        inner = "".join(f'<rect x="{x-48+i*11}" y="{y-30}" width="{5 if i%3 else 8}" height="60" fill="{CY}" stroke="none"/>' for i in range(9))
    elif kind == "shipping":
        inner = f'<rect x="{x-48}" y="{y-34}" width="96" height="70" rx="4"/><line x1="{x-48}" y1="{y-12}" x2="{x+48}" y2="{y-12}"/><line x1="{x}" y1="{y-34}" x2="{x}" y2="{y-12}" stroke="{GD}"/>'
    elif kind == "qr":
        inner = f'<path d="M{x-52} {y-28} V{y-52} H{x-28} M{x+28} {y-52} H{x+52} V{y-28} M{x+52} {y+28} V{y+52} H{x+28} M{x-28} {y+52} H{x-52} V{y+28}"/><rect x="{x-13}" y="{y-13}" width="26" height="26" fill="{GD}" stroke="none"/>'
    else:
        inner = ""
    return _ic(inner)

_icon_defs = [
    ("width", "عرض مفید", "WIDTH"), ("gsm", "گرماژ", "GSM"),
    ("composition", "ترکیب الیاف", "COMPOSITION"), ("lot", "شماره لات", "LOT NO."),
    ("color", "رنگ", "COLOR"), ("quantity", "متراژ / طاقه", "QUANTITY"),
    ("swatch", "نمونه", "SWATCH"), ("qc", "کنترل کیفیت", "QC"),
    ("care", "مراقبت", "CARE"), ("sku", "کد کالا", "SKU"),
    ("shipping", "ارسال", "SHIPPING"), ("qr", "دیجیتال / QR", "QR CODE"),
]
_icon_body = txt(1210, 70, 44, "آیکون‌های فنی و مشخصات محصول", CY, FA_D, "end", 700)
for _i, (_kind, _fa, _lt) in enumerate(_icon_defs):
    _cx = 55 + (_i % 4) * 308
    _cy = 140 + (_i // 4) * 238
    _icon_body += (f'<rect x="{_cx}" y="{_cy}" width="292" height="216" rx="14" fill="{IV}" stroke="{HL}" stroke-width="2"/>'
                   + _icon(_kind, _cx + 146, _cy + 82)
                   + txt(_cx + 146, _cy + 172, 29, _fa, CH, FA_B, "middle", 600)
                   + txt(_cx + 146, _cy + 202, 20, _lt, GD, MONO_F, "middle", 600, 2))
add(f"{G}/LOOMA_Graphic_Icon_Set_{VER}.svg",
    head(1280, 880, "LOOMA technical icon set",
         "Line-style technical icons (Cypress stroke, gold accent) for specification sheets, labels and web: "
         "width, GSM, composition, lot, colour, quantity, swatch, QC, care, SKU, shipping, QR.")
    + f'<rect width="1280" height="880" fill="{WH}"/>'
    + _icon_body)

add(f"{G}/LOOMA_Graphic_Design_Tokens_{VER}.svg",
    head(1240, 1320, "LOOMA spacing, radius and grid tokens",
         "4px spacing scale, corner-radius tokens and the 12-column layout grid. "
         "Bar visuals scaled 4x (spacing) and 3x (radius) for legibility; values are the true tokens.")
    + f'<rect width="1240" height="1320" fill="{WH}"/>'
    + txt(1190, 70, 44, "فاصله‌گذاری، فرم و شبکه‌بندی", CY, FA_D, "end", 700)
    + txt(1190, 138, 32, "مقیاس فاصله — پایه ۴px (نمایش ×۴)", CY, FA_D, "end", 700)
    + "".join(
        f'<rect x="{880-w}" y="{168+i*52}" width="{w}" height="30" fill="{CY if i%2==0 else GD}"/>'
        + txt(1210, 195 + i * 52, 28, lab, ST, FA_B, "end", 600)
        + txt(880 - w - 18, 195 + i * 52, 26, f"{v}px", CH, MONO_F, "end")
        for i, (v, lab) in enumerate([(4, "ریز"), (8, "کم"), (16, "استاندارد"), (24, "متوسط"), (32, "بزرگ"), (48, "بخش"), (64, "قهرمان"), (96, "فاصله سکشن")])
        for w in [v * 4])
    + txt(1190, 640, 32, "شعاع گوشه — بج ۴ · ورودی ۸ · دکمه ۱۰ · کارت ۱۲", CY, FA_D, "end", 700)
    + "".join(
        f'<rect x="{180+i*280}" y="680" width="200" height="120" rx="{r*3}" fill="none" stroke="{CY}" stroke-width="4"/>'
        + txt(280 + i * 280, 862, 28, t, CH, MONO_F, "middle", 600)
        for i, (r, t) in enumerate([(2, "badge 4px"), (3, "input 8px"), (4, "button 10px"), (4.5, "card 12px")]))
    + txt(1190, 945, 32, "شبکه‌بندی صفحه — ۱۲ ستون، گاتر ۲۴px", CY, FA_D, "end", 700)
    + "".join(f'<rect x="{64+i*96}" y="975" width="88" height="185" fill="{CY}" opacity="0.10"/>' for i in range(12))
    + "".join(f'<line x1="{60+i*96}" y1="975" x2="{60+i*96}" y2="1160" stroke="{HL}" stroke-width="2"/>' for i in range(12))
    + f'<line x1="1152" y1="975" x2="1152" y2="1160" stroke="{HL}" stroke-width="2"/>'
    + f'<rect x="60" y="975" width="1092" height="185" fill="none" stroke="{GD}" stroke-width="3"/>'
    + txt(606, 1225, 28, "حاشیه امن محتوا در چاپ: حداقل ۱۰mm از هر طرف (در فایل‌های چاپی رعایت شده)", ST, FA_B, "middle")
    + txt(606, 1275, 28, "خطوط: هیرلاین ۱px · بوردر کارت ۱.۵px · جداکننده طلایی فقط ۲ تا ۴px", ST, FA_B, "middle"))

add(f"{G}/LOOMA_Photography_Direction_{VER}.svg",
    head(1240, 980, "LOOMA photography art direction and cropping rules",
         "Neutral warm-ivory backgrounds, soft diffused light, true colour, drape video for PDP. "
         "Dashed gold = safe crop zone (80% centre). Never place the logo over the fabric subject.",
         defs=weave_def("ph", None, CY, "#E4D7B8", CY))
    + f'<rect width="1240" height="980" fill="{WH}"/>'
    + txt(1190, 70, 44, "جهت‌گیری عکاسی و قواعد کراپ", CY, FA_D, "end", 700)
    + "".join(
        f'<rect x="{x}" y="120" width="{w}" height="{h}" fill="url(#ph)" opacity="0.55"/>'
        + f'<rect x="{x}" y="120" width="{w}" height="{h}" fill="none" stroke="{CY}" stroke-width="3"/>'
        + f'<rect x="{x+w*0.1:.0f}" y="{120+h*0.1:.0f}" width="{w*0.8:.0f}" height="{h*0.8:.0f}" fill="none" stroke="{GD}" stroke-width="3" stroke-dasharray="10 7"/>'
        + txt(x + w / 2, 120 + h + 42, 28, lab, CY, FA_B, "middle", 700)
        for x, w, h, lab in [(60, 300, 375, "محصول ۴:۵ — کارت و PDP"), (400, 375, 375, "مربع ۱:۱ — شبکه اجتماعی"), (815, 365, 205, "عریض ۱۶:۹ — هدر وب")])
    + txt(1190, 620, 32, "اصول اجرا", CY, FA_D, "end", 700)
    + "".join(txt(1190, y, 30, s, CH, FA_B, "end", 400, None, 'direction="rtl"')
              for y, s in [(685, "نور نرم و پخش‌شده؛ بدون فلاش مستقیم و سایه سخت"),
                           (745, "پس‌زمینه خنثی هم‌خانواده عاجی گرم؛ بدون دکور شلوغ"),
                           (805, "رنگ واقعی پارچه — بدون فیلتر گرم یا اشباع اغراق‌شده"),
                           (865, "افتادگی پارچه با ویدئوی کوتاه ۵ ثانیه‌ای در صفحه محصول"),
                           (925, "سوژه داخل ناحیه امن ۸۰٪ میانی؛ لوگو هرگز روی بافت سوژه قرار نگیرد")]))

# ══ PHASE 2 — TYPOGRAPHY SYSTEM ═══════════════════════════════════════════════
_type_rows = [
    ("نمایشی فارسی", "Peyda / Dana — Bold", "پیش از دوخت، دقیق انتخاب کن", FA_D, 700, 33),
    ("تیتر ۱", "Peyda / Dana — Bold", "پارچه مانتویی کرپ", FA_D, 700, 38),
    ("تیتر ۲", "Peyda / Dana — Bold", "شناسنامه فنی محصول", FA_B, 700, 32),
    ("بدنه", "Peyda / Dana — Regular · LH 1.9", "تأمین پارچه متری و طاقه‌ای با کد ثابت", FA_B, 400, 21),
    ("توضیحی", "Peyda / Dana — Regular · Stone Gray", "اختلاف لات محتمل است؛ پیش از برش تأیید کنید", FA_B, 400, 20),
    ("فنی / داده", "IBM Plex Mono — Medium", "LM-FB-2418 · LOT L-1404-07", MONO_F, 500, 27),
    ("قیمت و عدد", "Peyda Bold + ارقام جدولی", "۱٬۲۵۰٬۰۰۰ تومان", FA_B, 700, 32),
]
_type_body = txt(1190, 70, 44, "سیستم تایپوگرافی دوزبانه", CY, FA_D, "end", 700)
_ty = 120
_type_body += (f'<rect x="60" y="{_ty}" width="1120" height="56" fill="{CY}"/>'
               + txt(1170, _ty + 38, 27, "سطح", IV, FA_B, "end", 700)
               + txt(920, _ty + 38, 27, "فونت / وزن", IV, FA_B, "end", 700)
               + txt(560, _ty + 38, 27, "نمونه", IV, FA_B, "end", 700))
_ty += 56
for _lab, _font_desc, _sample, _sf, _sw, _ss in _type_rows:
    _type_body += (f'<rect x="60" y="{_ty}" width="1120" height="92" fill="{"#FBF8F1" if (_ty//92) % 2 else WH}"/>'
                   + f'<line x1="60" y1="{_ty+92}" x2="1180" y2="{_ty+92}" stroke="{HL}" stroke-width="2"/>'
                   + txt(1170, _ty + 58, 29, _lab, CY, FA_B, "end", 700)
                   + txt(920, _ty + 58, 24, _font_desc, ST, LT_D if _sf in (MONO_F,) else FA_B, "end", 400, None, 'direction="ltr"' if _sf == MONO_F else 'direction="rtl"')
                   + txt(560, _ty + 58, _ss, _sample,
                         ST if _lab == "توضیحی" else CH, _sf, "end", _sw, None,
                         'direction="ltr"' if _sf == MONO_F else 'direction="rtl"'))
    _ty += 92
add(f"{G}/LOOMA_Brand_Type_System_{VER}.svg",
    head(1240, _ty + 240, "LOOMA typography system — Persian RTL and Latin LTR",
         "All Persian text: Peyda/Dana (commercial licence required); Vazirmatn (SIL OFL) is the fallback substitute. "
         "Latin display: Plus Jakarta Sans (SIL OFL). Technical/pricesetting: IBM Plex Mono (SIL OFL). "
         "Fallbacks: Tahoma, Arial, sans-serif. Persian digits in prose; tabular Latin digits in codes/prices (dir=ltr).")
    + f'<rect width="1240" height="{_ty+240}" fill="{WH}"/>'
    + _type_body
    + f'<rect x="60" y="{_ty+30}" width="1120" height="4" fill="{GD}"/>'
    + txt(1180, _ty + 95, 27, "بدنه فارسی: ارتفاع خط ۱٫۹ · تیتر لاتین: فاصله حروف مثبت ۱۰ تا ۳۰", CH, FA_B, "end")
    + txt(1180, _ty + 145, 27, "فونت جایگزین سیستم: Tahoma و Arial — در چاپ نهایی Outline شوند", CH, FA_B, "end")
    + txt(1180, _ty + 195, 27, "پیدا/دانا فونت اصلی فارسی (لایسنس تجاری)؛ وزیرمتن و Plus Jakarta Sans آزادند (SIL OFL)", WA, FA_B, "end", 600))


# ══ PHASE 2 — PACKAGING ADDITIONS (samples & shipping) ═══════════════════════
def _kv(rows, lx, vx, y0, step=88, fs=38, line_x0=None, line_x1=None):
    out = ""
    for i, (lab, val, latin) in enumerate(rows):
        y = y0 + i * step
        if line_x0 is not None:
            out += f'<line x1="{line_x0}" y1="{y-step+26}" x2="{line_x1}" y2="{y-step+26}" stroke="{HL}" stroke-width="2"/>'
        out += txt(lx, y, fs, lab, ST, FA_B, "end", 600)
        out += (txt(vx - 300, y, fs, val, CH, MONO_F, "start", 500, 0, 'direction="ltr"') if latin
                else txt(vx, y, fs, val, CH, FA_B, "end", 400, None, 'direction="rtl"'))
    return out


add(f"{PR}/LOOMA_Packaging_SampleEnvelope_{VER}.svg",
    mm(240, 180, "LOOMA fabric sample envelope 20x20",
       "240x180mm envelope for 20x20cm swatches with product passport data. Recipient fields are placeholders.")
    + f'<rect width="2400" height="1800" fill="{IV}"/>'
    + f'<polygon points="15,15 2385,15 1200,790" fill="#EFE7D3" stroke="{HL}" stroke-width="3"/>'
    + f'<line x1="15" y1="1785" x2="1200" y2="790" stroke="{HL}" stroke-width="3"/>'
    + f'<line x1="2385" y1="1785" x2="1200" y2="790" stroke="{HL}" stroke-width="3"/>'
    + txt(2310, 125, 46, "لوما | LOOMA TEXTILES", CY, FA_B, "end", 700)
    + txt(2310, 185, 34, "[نشانی فرستنده — PLACEHOLDER]", ST, FA_B, "end")
    + mono(1115, 880, 170, CY)
    + txt(1200, 1195, 66, "نمونه پارچه", CY, FA_D, "middle", 700)
    + txt(1200, 1285, 40, "۲۰ × ۲۰ سانتی‌متر · همراه شناسنامه کد کالا", ST, FA_B, "middle")
    + f'<rect x="1050" y="1335" width="300" height="5" fill="{GD}"/>'
    + f'<rect x="15" y="1540" width="2370" height="245" fill="{CY}"/>'
    + txt(2310, 1645, 44, "گیرنده: [نام گیرنده — PLACEHOLDER]", IV, FA_B, "end", 600)
    + txt(2310, 1720, 34, "[تلفن گیرنده — PLACEHOLDER]", "#D8CDB2", FA_B, "end")
    + txt(90, 1645, 42, "LM-SAMPLE-20", GD, MONO_F, "start", 600, 1, 'direction="ltr"')
    + f'<rect x="15" y="15" width="2370" height="1770" fill="none" stroke="{HL}" stroke-width="3"/>')

add(f"{PR}/LOOMA_Packaging_SwatchCard_{VER}.svg",
    mm(148, 210, "LOOMA swatch card A5",
       "148x210mm swatch card: fabric window filled with the weave pattern as a placeholder — "
       "mount a real 20x20 swatch here at production. Sample data shown.",
       defs=weave_def("swc", IV, CY, "#E4D7B8", CY))
    + f'<rect width="1480" height="2100" fill="{IV}"/>'
    + f'<rect x="15" y="15" width="1450" height="150" fill="{CY}"/>'
    + mono(1340, 42, 95, IV)
    + txt(1310, 120, 60, "لوما", IV, FA_D, "end", 700)
    + txt(55, 112, 32, "LOOMA TEXTILES", GD, LT_D, "start", 700, 5)
    + f'<rect x="140" y="240" width="1200" height="850" fill="url(#swc)" stroke="{HL}" stroke-width="3"/>'
    + f'<rect x="960" y="1010" width="340" height="66" fill="{WH}" stroke="{HL}" stroke-width="2"/>'
    + txt(1130, 1055, 38, "LM-FB-2418", CH, MONO_F, "middle", 600, 1, 'direction="ltr"')
    + _kv([("کد کالا", "LM-FB-2418", True), ("جنس", "[نمونه]", False), ("رنگ", "سرمه‌ای", False),
           ("عرض مفید", "150 CM", True), ("گرماژ", "—", False), ("شماره لات", "L-0000", True),
           ("کاربرد", "مانتو، مجلسی", False)],
          1400, 1120, 1250, 95, 40, 140, 1400)
    + f'<rect x="140" y="1945" width="1200" height="4" fill="{GD}"/>'
    + txt(740, 2025, 31, "نمونه ۲۰×۲۰ — رنگ نهایی تابع لات است؛ پیش از سفارش تأیید کنید", WA, FA_B, "middle", 700)
    + f'<rect x="15" y="15" width="1450" height="2070" fill="none" stroke="{HL}" stroke-width="3"/>')

add(f"{PR}/LOOMA_Packaging_B2BSampleFolder_{VER}.svg",
    mm(480, 320, "LOOMA B2B sample folder — flat layout",
       "480x320mm flat folder (open): right panel = Cypress front cover, centre = spine, "
       "left panel = inside back with order steps and swatch pocket. Red dashed lines are fold guides for prepress.",
       defs=weave_def("fld", None, GD, "#8A6D2F"))
    + f'<rect width="4800" height="3200" fill="{IV}"/>'
    + f'<rect x="3200" y="15" width="1585" height="3170" fill="{CY}"/>'
    + f'<rect x="2920" y="15" width="280" height="3170" fill="{CY_A}"/>'
    + f'<rect x="3200" y="2980" width="1585" height="205" fill="url(#fld)" opacity="0.5"/>'
    + mono(3680, 620, 620, GD)
    + txt(3992, 1520, 175, "LOOMA", IV, LT_D, "middle", 800, 24)
    + f'<rect x="3742" y="1585" width="500" height="6" fill="{GD}"/>'
    + txt(3992, 1745, 80, "کیت نمونه B2B", IV, FA_B, "middle", 700)
    + txt(3992, 1855, 44, "B2B SAMPLE KIT", GD, LT_D, "middle", 600, 10)
    + txt(2820, 330, 74, "راهنمای سفارش نمونه", CY, FA_D, "end", 700)
    + "".join(
        f'<circle cx="2720" cy="{y-16}" r="36" fill="{GD}"/>'
        + txt(2720, y - 2, 40, n, WH, MONO_F, "middle", 700)
        + txt(2640, y, 46, t, CH, FA_B, "end", 500)
        for y, n, t in [(520, "1", "سوئیچ موردنظر را از کاتالوگ انتخاب کنید"),
                        (700, "2", "کد کالا و لات را در واتساپ ارسال کنید"),
                        (880, "3", "نمونه ۲۰×۲۰ پیش از خرید تأیید می‌شود"),
                        (1060, "4", "هزینه نمونه در سفارش اول کسر می‌شود")])
    + f'<rect x="300" y="1300" width="1600" height="950" fill="#FBF8F1" stroke="{CY}" stroke-width="4"/>'
    + f'<line x1="300" y1="1300" x2="1900" y2="2250" stroke="{CY}" stroke-width="3" stroke-dasharray="16 12"/>'
    + txt(1100, 1780, 52, "جیب سوئیچ‌ها", CY, FA_B, "middle", 700)
    + txt(2820, 2450, 44, "هر سوئیچ همراه کارت مشخصات کد کالا ارسال می‌شود", ST, FA_B, "end")
    + f'<g data-guide="guides-remove-at-prepress">'
      f'<line x1="2920" y1="0" x2="2920" y2="3200" stroke="{ER}" stroke-width="5" stroke-dasharray="34 20"/>'
      f'<line x1="3200" y1="0" x2="3200" y2="3200" stroke="{ER}" stroke-width="5" stroke-dasharray="34 20"/>'
      + txt(3060, 90, 44, "fold guides", ER, FA_B, "middle", 400, None, 'direction="ltr"')
      + "</g>"
    + f'<rect x="15" y="15" width="4770" height="3170" fill="none" stroke="{HL}" stroke-width="3"/>')

add(f"{PR}/LOOMA_Packaging_SampleBox_{VER}.svg",
    mm(600, 400, "LOOMA sample collection box — flat dieline",
       "600x400mm flat box layout: lid (top centre), front/back and side panels. "
       "Red dashed lines are fold guides; confirm board stock and tuck construction with the box maker.")
    + f'<rect width="6000" height="4000" fill="{IV}"/>'
    + f'<rect x="1900" y="250" width="2200" height="1050" fill="{CY}"/>'
    + mono(2790, 470, 420, GD)
    + txt(3000, 1080, 120, "LOOMA", IV, LT_D, "middle", 800, 18)
    + f'<rect x="1900" y="1400" width="2200" height="900" fill="{IV}" stroke="{CY}" stroke-width="5"/>'
    + txt(3000, 1900, 84, "کالکشن نمونه لوما", CY, FA_D, "middle", 700)
    + f'<rect x="300" y="1400" width="1500" height="900" fill="#FBF8F1" stroke="{HL}" stroke-width="4"/>'
    + f'<rect x="4200" y="1400" width="1500" height="900" fill="#FBF8F1" stroke="{HL}" stroke-width="4"/>'
    + f'<rect x="1900" y="2400" width="2200" height="900" fill="{IV}" stroke="{CY}" stroke-width="5"/>'
    + txt(3000, 2900, 76, "LOOMA TEXTILES — SAMPLE COLLECTION", CY, LT_D, "middle", 600, 8)
    + f'<rect x="950" y="250" width="850" height="1050" fill="none" stroke="{HL}" stroke-width="4"/>'
    + f'<rect x="4200" y="250" width="850" height="1050" fill="none" stroke="{HL}" stroke-width="4"/>'
    + f'<rect x="1900" y="3400" width="2200" height="450" fill="none" stroke="{HL}" stroke-width="4"/>'
    + f'<g data-guide="guides-remove-at-prepress" stroke="{ER}" stroke-width="5" stroke-dasharray="30 18">'
      '<line x1="1900" y1="250" x2="1900" y2="3850"/><line x1="4100" y1="250" x2="4100" y2="3850"/>'
      '<line x1="300" y1="1400" x2="5700" y2="1400"/><line x1="300" y1="2300" x2="5700" y2="2300"/>'
      '<line x1="1900" y1="3300" x2="4100" y2="3300"/></g>'
    + txt(3000, 3950, 40, "خط‌چین قرمز = خط تا (راهنما — در چاپ نهایی حذف شود)", ER, FA_B, "middle", 600))

add(f"{PR}/LOOMA_Packaging_CartonBox_{VER}.svg",
    mm(900, 600, "LOOMA shipping carton — flat dieline",
       "900x600mm carton flat layout (4 panels + flaps). Front panel: monogram, wordmark and handling marks. "
       "Fill panel: shipping data placeholders. Red dashed lines are fold guides.",)
    + f'<rect width="9000" height="6000" fill="#EFE6D2"/>'
    + "".join(f'<rect x="{90+i*2205}" y="1500" width="2205" height="3000" fill="{IV}" stroke="{CY}" stroke-width="5"/>' for i in range(4))
    + "".join(f'<rect x="{90+i*2205}" y="450" width="2205" height="1050" fill="{IV}" stroke="{CY}" stroke-width="5"/>' for i in range(4))
    + "".join(f'<rect x="{90+i*2205}" y="4500" width="2205" height="1050" fill="{IV}" stroke="{CY}" stroke-width="5"/>' for i in range(4))
    + f'<rect x="4500" y="450" width="2205" height="1050" fill="{GD}" opacity="0.25"/>'
    + mono(5362, 1850, 480, CY)
    + txt(5602, 2700, 300, "LOOMA", CY, LT_D, "middle", 800, 30)
    + txt(5602, 2920, 90, "پارچه متری و طاقه‌ای", ST, FA_B, "middle")
    + f'<path d="M5380 3250 v-260 M5300 3100 l80 -110 l80 110 M5825 3250 v-260 M5745 3100 l80 -110 l80 110" stroke="{CY}" stroke-width="22" fill="none"/>'
    + txt(5602, 3450, 80, "این سمت بالا", CY, FA_B, "middle", 700)
    + txt(1080, 1950, 110, "اطلاعات ارسال", CY, FA_D, "middle", 700)
    + txt(1080, 2200, 85, "[فرستنده — PLACEHOLDER]", ST, FA_B, "middle")
    + txt(1080, 2400, 85, "[گیرنده — PLACEHOLDER]", ST, FA_B, "middle")
    + barcode(300, 2700, 1560, 420, "LM-SHIP-0000")
    + txt(5602, 3900, 85, "[نشانه شکستنی — در صورت نیاز]", WA, FA_B, "middle", 600)
    + f'<g data-guide="guides-remove-at-prepress" stroke="{ER}" stroke-width="6" stroke-dasharray="36 22">'
      '<line x1="2295" y1="450" x2="2295" y2="5550"/><line x1="4500" y1="450" x2="4500" y2="5550"/>'
      '<line x1="6705" y1="450" x2="6705" y2="5550"/><line x1="90" y1="1500" x2="8910" y2="1500"/>'
      '<line x1="90" y1="4500" x2="8910" y2="4500"/></g>'
    + txt(4500, 5900, 46, "خط‌چین قرمز = خط تا (راهنما — در تولید نهایی حذف شود)", ER, FA_B, "middle", 600))

add(f"{PR}/LOOMA_Shipping_Sticker_{VER}.svg",
    mm(100, 150, "LOOMA shipping sticker label",
       "100x150mm shipping label. Sender is fixed brand data; recipient fields, barcode and QR data are placeholders.")
    + f'<rect width="1000" height="1500" fill="{WH}"/>'
    + f'<rect x="12" y="12" width="976" height="170" fill="{CY}"/>'
    + mono(855, 42, 110, IV)
    + txt(830, 128, 54, "لوما", IV, FA_D, "end", 700)
    + txt(50, 120, 34, "LOOMA TEXTILES", GD, LT_D, "start", 700, 4)
    + txt(950, 280, 36, "فرستنده: لوما | LOOMA TEXTILES", CH, FA_B, "end", 700)
    + txt(950, 338, 30, "[نشانی و تلفن — PLACEHOLDER]", ST, FA_B, "end")
    + f'<rect x="40" y="390" width="920" height="300" fill="#FBF8F1" stroke="{HL}" stroke-width="3"/>'
    + txt(920, 460, 38, "گیرنده:", CY, FA_B, "end", 700)
    + txt(920, 530, 34, "[نام گیرنده — PLACEHOLDER]", CH, FA_B, "end")
    + txt(920, 592, 32, "[نشانی کامل — PLACEHOLDER]", ST, FA_B, "end")
    + txt(920, 650, 32, "[تلفن گیرنده — PLACEHOLDER]", ST, FA_B, "end")
    + barcode(150, 770, 700, 240, "LM-SHIP-0000")
    + qr_placeholder(700, 1080, 190)
    + txt(795, 1320, 28, "پیگیری ارسال", CY, FA_B, "middle", 600)
    + f'<path d="M150 1180 v-130 M115 1090 l35 -40 l35 40 M330 1180 v-130 M295 1090 l35 -40 l35 40" stroke="{CY}" stroke-width="11" fill="none"/>'
    + txt(240, 1245, 30, "این سمت بالا", CY, FA_B, "middle", 600)
    + f'<rect x="40" y="1390" width="920" height="4" fill="{GD}"/>'
    + txt(500, 1445, 26, "برچسب ارسال لوما — داده‌ها نمونه‌اند", ST, FA_B, "middle")
    + f'<rect x="12" y="12" width="976" height="1476" fill="none" stroke="{HL}" stroke-width="3"/>')

add(f"{PR}/LOOMA_Shipping_PackingSlip_A5_{VER}.svg",
    mm(148, 210, "LOOMA packing slip A5",
       "148x210mm packing slip: item checklist with QC tick boxes. Sample row shown.")
    + f'<rect width="1480" height="2100" fill="{WH}"/>'
    + mono(1335, 90, 110, CY)
    + txt(1305, 185, 66, "لوما", CY, FA_D, "end", 700)
    + txt(140, 185, 58, "برگه بسته‌بندی", CY, FA_D, "start", 700)
    + txt(140, 245, 26, "PACKING SLIP", ST, LT_D, "start", 600, 4)
    + f'<rect x="140" y="300" width="1200" height="4" fill="{GD}"/>'
    + txt(1340, 385, 36, "گیرنده: [PLACEHOLDER]  ·  سفارش: LOOMA-ORD-0000", CH, FA_B, "end", 500)
    + f'<rect x="140" y="430" width="1200" height="70" fill="{CY}"/>'
    + "".join(txt(cx, 478, 32, t, IV, FA_B, "middle", 700) for cx, t in [(1230, "ردیف"), (1020, "کد کالا"), (700, "شرح"), (420, "متراژ"), (215, "بررسی")])
    + "".join(
        (f'<rect x="140" y="{540+i*95}" width="1200" height="95" fill="{"#FBF8F1" if i%2==0 else WH}"/>'
         + f'<rect x="175" y="{572+i*95}" width="34" height="34" fill="none" stroke="{CY}" stroke-width="3"/>'
         + "".join(txt(cx, 600 + i * 95, 32, t, CH, MONO_F if lat else FA_B, "middle", 500 if lat else 400, 0 if lat else None,
                       'direction="ltr"' if lat else 'direction="rtl"')
                   for cx, t, lat in [(1230, str(i + 1) if i == 0 else "", False), (1020, "LM-FB-2418" if i == 0 else "", True),
                                      (700, "کرپ مانتویی — سرمه‌ای" if i == 0 else "", False), (420, "40 M" if i == 0 else "", True)]))
        for i in range(7))
    + f'<rect x="900" y="{540+7*95+40}" width="440" height="240" fill="none" stroke="{HL}" stroke-width="2"/>'
    + txt(1300, 1335, 34, "بسته‌بند: [نام]", ST, FA_B, "end")
    + txt(1300, 1425, 34, "بازبین QC: [نام]", ST, FA_B, "end")
    + txt(1340, 1620, 34, "تعداد طاقه / کارتن: [PLACEHOLDER]", CH, FA_B, "end", 600)
    + txt(1340, 1720, 34, "وزن ناخالص: [PLACEHOLDER] کیلوگرم", CH, FA_B, "end", 600)
    + f'<rect x="0" y="1950" width="1480" height="150" fill="{CY}"/>'
    + txt(740, 2045, 32, "لوما | LOOMA TEXTILES — پیش از ارسال، لات و متراژ بازبینی شود", IV, FA_B, "middle"))

add(f"{PR}/LOOMA_Marketing_ThankYouCard_Front_{VER}.svg",
    mm(148, 105, "LOOMA thank-you card — front",
       "148x105mm thank-you card front, enclosed with orders.",
       defs=weave_def("ty", None, GD, "#8A6D2F"))
    + f'<rect width="1480" height="1050" fill="{IV}"/>'
    + mono(610, 130, 260, GD)
    + txt(740, 560, 86, "با تشکر از خرید شما", CY, FA_D, "middle", 700)
    + f'<rect x="590" y="610" width="300" height="4" fill="{GD}"/>'
    + txt(740, 695, 42, "پیش از دوخت، دقیق انتخاب کن", ST, FA_B, "middle")
    + f'<rect x="0" y="910" width="1480" height="140" fill="url(#ty)" opacity="0.65"/>'
    + f'<rect x="12" y="12" width="1456" height="1026" fill="none" stroke="{HL}" stroke-width="3"/>')

add(f"{PR}/LOOMA_Marketing_ThankYouCard_Back_{VER}.svg",
    mm(148, 105, "LOOMA thank-you card — back",
       "148x105mm thank-you card back with contact data and QR placeholder (replace with a real code).")
    + f'<rect width="1480" height="1050" fill="{CY}"/>'
    + mono(650, 90, 180, IV)
    + txt(740, 380, 38, "+98 000 000 0000 · www.domain.placeholder", IV, MONO_F, "middle", 400, 1, 'direction="ltr"')
    + txt(740, 445, 36, "[@looma.textiles — PLACEHOLDER]", GD, MONO_F, "middle", 500, 1, 'direction="ltr"')
    + qr_placeholder(620, 510, 240)
    + txt(740, 830, 36, "برای سفارش مجدد، کد روی لیبل را اسکن کنید", IV, FA_B, "middle", 600)
    + txt(740, 945, 40, "لوما | LOOMA TEXTILES", "#D8CDB2", FA_B, "middle", 700))

# ══ PHASE 2 — CORPORATE MATERIALS (additions) ════════════════════════════════
def _corp_header(title_fa, title_lt):
    return (mono(1780, 100, 180, CY)
            + txt(1740, 205, 105, "لوما", CY, FA_D, "end", 700)
            + txt(1740, 268, 35, "LOOMA TEXTILES", GD, LT_D, "end", 600, 8)
            + txt(140, 200, 84, title_fa, CY, FA_D, "start", 700)
            + txt(140, 262, 34, title_lt, ST, LT_D, "start", 600, 6)
            + f'<rect x="140" y="320" width="1820" height="5" fill="{GD}"/>')

def _corp_footer():
    return (f'<rect x="0" y="2820" width="2100" height="150" fill="{CY}"/>'
            + txt(1050, 2892, 34, "لوما | LOOMA TEXTILES — پارچه متری و طاقه‌ای · روسری ژاکارد", IV, FA_B, "middle")
            + txt(1050, 2948, 28, "+98 000 000 0000 · www.domain.placeholder", "#D8CDB2", MONO_F, "middle", 400, 1, 'direction="ltr"'))

add(f"{PR}/LOOMA_Quotation_Official_A4_{VER}.svg",
    mm(210, 297, "LOOMA official quotation A4",
       "210x297mm official quotation (استعلام قیمت رسمی) with tier pricing and validity terms. All data is placeholder/sample.")
    + f'<rect width="2100" height="2970" fill="{WH}"/>'
    + _corp_header("استعلام قیمت رسمی", "OFFICIAL QUOTATION")
    + f'<rect x="1050" y="365" width="910" height="220" fill="#FBF8F1" stroke="{HL}" stroke-width="2"/>'
    + txt(1930, 425, 36, "خریدار", GD, FA_B, "end", 700)
    + "".join(txt(1930, y, 36, s, CH, FA_B, "end", 400, None, 'direction="rtl"')
              for y, s in [(490, "شرکت / شخص: [PLACEHOLDER]"), (548, "رابط: [PLACEHOLDER]")])
    + f'<rect x="140" y="365" width="910" height="220" fill="#FBF8F1" stroke="{HL}" stroke-width="2"/>'
    + txt(1020, 425, 36, "فروشنده", GD, FA_B, "end", 700)
    + "".join(txt(1020, y, 36, s, CH, FA_B, "end", 400, None, 'direction="rtl"')
              for y, s in [(490, "لوما | LOOMA TEXTILES"), (548, "تلفن: [PLACEHOLDER]")])
    + txt(1960, 675, 38, "شماره استعلام: ", CY, FA_B, "end", 700)
    + txt(1700, 675, 38, "LOOMA-QTN-0000", CH, MONO_F, "end", 500, 0, 'direction="ltr"')
    + f'<rect x="140" y="730" width="1820" height="110" fill="#FBF8F1" stroke="{HL}" stroke-width="2"/>'
    + txt(1930, 800, 38, "اعتبار پیشنهاد: [۱۴] روز از تاریخ صدور · تاریخ: [PLACEHOLDER]", CH, FA_B, "end", 600)
    + f'<rect x="140" y="900" width="1820" height="84" fill="{CY}"/>'
    + "".join(txt(cx, 956, 33, t, IV, FA_B, "middle", 700)
              for cx, t in [(1900, "ردیف"), (1625, "کد کالا"), (1225, "شرح پارچه"), (905, "رنگ / لات"), (605, "عرض"), (430, "قیمت متری"), (248, "قیمت طاقه‌ای")])
    + "".join(
        ((f'<rect x="140" y="{984+i*100}" width="1820" height="100" fill="#FBF8F1"/>' if i % 2 == 0 else "")
         + f'<line x1="140" y1="{1084+i*100}" x2="1960" y2="{1084+i*100}" stroke="{HL}" stroke-width="2"/>'
         + ("".join(txt(cx, 1048, 34, t, CH, MONO_F if lat else FA_B, "middle", 500 if lat else 400, 0 if lat else None,
                        'direction="ltr"' if lat else 'direction="rtl"')
                    for cx, t, lat in [(1900, "۱", False), (1625, "LM-FB-2418", True), (1225, "کرپ مانتویی", False),
                                       (905, "سرمه‌ای", False), (605, "150 CM", True), (430, "[000,000]", True),
                                       (248, "[000,000]", True)]) if i == 0 else ""))
        for i in range(6))
    + f'<rect x="140" y="1620" width="1820" height="165" fill="#FBF8F1" stroke="{HL}" stroke-width="2"/>'
    + txt(1930, 1700, 38, "قیمت پلکانی عمده:", CY, FA_B, "end", 700)
    + txt(1930, 1765, 36, "لایه اول: یک تا چهار طاقه — لایه دوم: پنج طاقه و بیشتر — هزینه نمونه در سفارش اول کسر می‌شود", CH, FA_B, "end", 400, None, 'direction="rtl"')
    + txt(1930, 1905, 38, "شرایط:", CY, FA_B, "end", 700)
    + "".join(txt(1930, y, 36, n, GD, FA_B, "end", 700, None, 'direction="rtl"')
              + txt(1860, y, 36, s, CH, FA_B, "end", 400, None, 'direction="rtl"')
              for y, n, s in [(1970, "۱)", "قیمت‌ها پس از تأیید نمونه و لات نهایی می‌شوند؛ اختلاف لات پیش از برش کنترل شود"),
                              (2035, "۲)", "زمان تحویل تولید اختصاصی پس از بررسی فنی اعلام می‌شود"),
                              (2100, "۳)", "این استعلام تعهد قطعی ایجاد نمی‌کند و تا پایان اعتبار معتبر است")])
    + f'<rect x="1050" y="2220" width="910" height="270" fill="none" stroke="{HL}" stroke-width="2"/>'
    + txt(1930, 2290, 36, "مهر و امضای خریدار", ST, FA_B, "end", 600)
    + f'<rect x="140" y="2220" width="910" height="270" fill="none" stroke="{HL}" stroke-width="2"/>'
    + txt(1020, 2290, 36, "امضای فروشنده", ST, FA_B, "end", 600)
    + _corp_footer())

add(f"{PR}/LOOMA_Product_SpecSheet_A4_{VER}.svg",
    mm(210, 297, "LOOMA product specification sheet A4",
       "210x297mm technical specification sheet per SKU. Sample data; unconfirmed values must stay marked as such.",
       defs=weave_def("spc", IV, CY, "#E4D7B8", CY))
    + f'<rect width="2100" height="2970" fill="{WH}"/>'
    + f'<rect x="0" y="0" width="2100" height="270" fill="{CY}"/>'
    + mono(1830, 55, 160, IV)
    + txt(1800, 165, 92, "شناسنامه فنی محصول", IV, FA_D, "end", 700)
    + txt(140, 150, 64, "PRODUCT", IV, LT_D, "start", 800, 8)
    + txt(140, 225, 64, "SPECIFICATION", GD, LT_D, "start", 800, 8)
    + f'<rect x="140" y="330" width="850" height="720" fill="url(#spc)" stroke="{HL}" stroke-width="3"/>'
    + f'<rect x="640" y="960" width="330" height="70" fill="{WH}" stroke="{HL}" stroke-width="2"/>'
    + txt(805, 1007, 40, "LM-FB-2418", CH, MONO_F, "middle", 600, 1, 'direction="ltr"')
    + _kv([("ترکیب الیاف", "[PLACEHOLDER]", False), ("عرض مفید", "150 CM", True),
           ("گرماژ", "— تأیید نشده", False), ("بافت", "[نمونه]", False),
           ("پرداخت نهایی", "[PLACEHOLDER]", False), ("رنگ‌بندی", "سرمه‌ای [نمونه]", False),
           ("کاربرد", "مانتو، مجلسی", False), ("حداقل سفارش", "[PLACEHOLDER]", False),
           ("زمان تحویل", "پس از بررسی فنی", False)],
          1930, 1660, 470, 92, 38)
    + "".join(f'<line x1="1060" y1="{420+i*92}" x2="1960" y2="{420+i*92}" stroke="{HL}" stroke-width="2"/>' for i in range(9))
    + txt(140, 1180, 38, "نمادهای فنی", CY, FA_D, "start", 700)
    + "".join(_icon(k, 250 + i * 210, 1265) + txt(250 + i * 210, 1385, 28, lab, ST, FA_B, "middle", 600)
              for i, (k, lab) in enumerate([("width", "عرض مفید"), ("gsm", "گرماژ"), ("composition", "ترکیب الیاف"), ("care", "مراقبت")]))
    + f'<rect x="140" y="1460" width="1820" height="430" fill="#FBF8F1" stroke="{HL}" stroke-width="2"/>'
    + txt(1930, 1540, 40, "چک‌لیست کنترل کیفیت (QC)", CY, FA_B, "end", 700)
    + "".join(
        f'<rect x="1830" y="{1605+i*78}" width="40" height="40" fill="none" stroke="{CY}" stroke-width="3"/>'
        + txt(1800, 1642 + i * 78, 38, t, CH, FA_B, "end", 400, None, 'direction="rtl"')
        for i, t in enumerate(["تأیید عرض مفید با متر استاندارد", "تطابق رنگ با نمونه (اختلاف لات کنترل شود)",
                               "بازبینی متراژ طاقه و شماره لات", "ثبت نتیجه در شناسنامه کد"]))
    + txt(1930, 2050, 38, "وضعیت تأیید: [در انتظار تأیید فنی — PLACEHOLDER]", WA, FA_B, "end", 700)
    + txt(1930, 2160, 36, "نمونه ۲۰×۲۰ پیش از خرید عمده قابل سفارش است؛ هزینه آن در سفارش اول کسر می‌شود", ST, FA_B, "end")
    + f'<rect x="140" y="2280" width="1820" height="260" fill="none" stroke="{HL}" stroke-width="2"/>'
    + txt(1930, 2350, 36, "تأیید کارشناس فنی: [نام و امضا]", ST, FA_B, "end", 600)
    + _corp_footer())

add(f"{PR}/LOOMA_CompanyProfile_Cover_A4_{VER}.svg",
    mm(210, 297, "LOOMA company profile cover A4",
       "210x297mm company profile cover, Cypress field with gold weave strip.",
       defs=weave_def("cp", None, GD, "#8A6D2F"))
    + f'<rect width="2100" height="2970" fill="{CY}"/>'
    + f'<rect x="1880" y="0" width="220" height="2970" fill="url(#cp)" opacity="0.45"/>'
    + mono(790, 650, 520, GD)
    + txt(1050, 1480, 195, "LOOMA", IV, LT_D, "middle", 800, 28)
    + f'<rect x="800" y="1540" width="500" height="6" fill="{GD}"/>'
    + txt(1050, 1720, 92, "پروفایل شرکت", IV, FA_D, "middle", 700)
    + txt(1050, 1835, 46, "COMPANY PROFILE", GD, LT_D, "middle", 600, 12)
    + txt(1050, 1985, 44, "تأمین استاندارد منسوجات", "#D8CDB2", FA_B, "middle")
    + f'<rect x="0" y="2680" width="2100" height="290" fill="{GD}"/>'
    + txt(1050, 2875, 48, "LOOMA TEXTILES · ۱۴۰۴", CY_A, MONO_F, "middle", 600, 2))

add(f"{PR}/LOOMA_WholesaleCatalog_Cover_A4_{VER}.svg",
    mm(297, 210, "LOOMA wholesale catalog cover A4 landscape",
       "297x210mm wholesale catalog cover (landscape) with bilingual lockup panel.")
    + f'<rect width="2970" height="2100" fill="{IV}"/>'
    + f'<rect x="1870" y="0" width="1100" height="2100" fill="{CY}"/>'
    + mono(2240, 520, 360, IV)
    + txt(2420, 1130, 150, "LOOMA", IV, LT_D, "middle", 800, 20)
    + txt(2420, 1250, 52, "TEXTILES", GD, LT_D, "middle", 600, 14)
    + txt(1820, 430, 38, "فروش عمده و سازمانی", GD, FA_B, "end", 700)
    + txt(1820, 610, 118, "کاتالوگ عمده", CY, FA_D, "end", 700)
    + txt(1820, 750, 118, "پارچه و ژاکارد", CY, FA_D, "end", 700)
    + f'<rect x="1320" y="830" width="500" height="6" fill="{GD}"/>'
    + "".join(f'<rect x="{x}" y="940" width="430" height="92" rx="46" fill="none" stroke="{CY}" stroke-width="4"/>'
              + txt(x + 215, 1002, 40, t, CY, FA_B, "middle", 600)
              for x, t in [(1390, "نمونه B2B"), (930, "قیمت پلکانی"), (470, "کد ثابت")])
    + txt(1820, 1240, 44, "تأمین استاندارد منسوجات برای تولیدکنندگان، مزون‌ها و فروشگاه‌ها", ST, FA_B, "end")
    + txt(1820, 1850, 38, "WHOLESALE CATALOG · www.domain.placeholder", ST, MONO_F, "end", 500, 2, 'direction="ltr"'))


# ══ PHASE 2 — DIGITAL IDENTITY (web & mobile artboards) ══════════════════════
def _web_header():
    """1440x120 RTL site header: B2B strip + logo, nav, search."""
    nav = "".join(txt(1120 - i * 125, 92, 21, t, CH, FA_B, "middle", 600)
                  for i, t in enumerate(["پارچه متری", "روسری ژاکارد", "پرده و دکور", "اتلیه", "فروش عمده", "درباره ما"]))
    return (
        f'<rect x="0" y="0" width="1440" height="36" fill="{CY}"/>'
        + txt(40, 25, 15, "LOOMA TRADE — B2B", GD, LT_D, "start", 600, 2)
        + txt(1400, 25, 16, "فروش عمده و سازمانی — دریافت کاتالوگ همکاران", IV, FA_B, "end")
        + f'<rect x="0" y="36" width="1440" height="84" fill="{IV}"/>'
        + f'<line x1="0" y1="120" x2="1440" y2="120" stroke="{HL}" stroke-width="2"/>'
        + mono(1358, 52, 52, CY)
        + txt(1342, 94, 34, "LOOMA", CY, LT_D, "end", 800, 2)
        + nav
        + f'<rect x="70" y="58" width="300" height="44" rx="22" fill="{WH}" stroke="{HL}" stroke-width="2"/>'
        + txt(348, 88, 16, "جست‌وجو با کد کالا…", ST, FA_B, "end")
    )


add(f"{D}/LOOMA_Web_Header_v1.0.svg",
    head(1440, 120, "LOOMA website header (desktop, RTL)",
         "RTL header: dark B2B strip, monogram + wordmark at right (start), Persian nav, SKU search pill at left.")
    + _web_header())

add(f"{D}/LOOMA_Web_HomepageHero_v1.0.svg",
    head(1440, 760, "LOOMA homepage hero section (desktop)",
         "Hero artboard: RTL headline block with dual CTAs (purchase / swatch) and a weave image panel with status chips.",
         defs=weave_def("hero", None, CY, "#E4D7B8", CY))
    + f'<rect width="1440" height="760" fill="{IV}"/>'
    + f'<rect x="0" y="0" width="80" height="760" fill="url(#hero)" opacity="0.5"/>'
    + f'<rect x="120" y="110" width="560" height="540" fill="url(#hero)" opacity="0.45"/>'
    + f'<rect x="120" y="110" width="560" height="540" fill="none" stroke="{HL}" stroke-width="3"/>'
    + mono(300, 280, 200, CY, extra='fill-opacity="0.16"')
    + f'<rect x="150" y="150" width="230" height="56" rx="28" fill="{WH}" stroke="{HL}" stroke-width="2"/>'
    + f'<circle cx="345" cy="178" r="8" fill="{SU}"/>'
    + txt(330, 188, 24, "نمونه موجود", CH, FA_B, "end", 600)
    + txt(1320, 185, 25, "تأمین استاندارد منسوجات", GD, FA_B, "end", 700)
    + txt(1320, 290, 76, "پیش از دوخت،", CY, FA_D, "end", 700)
    + txt(1320, 385, 76, "دقیق انتخاب کن", CY, FA_D, "end", 700)
    + txt(1320, 460, 27, "پارچه متری و طاقه‌ای با شناسنامه فنی شفاف", ST, FA_B, "end")
    + f'<rect x="1020" y="510" width="300" height="64" rx="10" fill="{CY}"/>'
    + txt(1170, 552, 25, "مشاهده پارچه‌ها", IV, FA_B, "middle", 700)
    + f'<rect x="660" y="510" width="330" height="64" rx="10" fill="none" stroke="{CY}" stroke-width="3"/>'
    + txt(825, 552, 25, "سفارش نمونه ۲۰×۲۰", CY, FA_B, "middle", 700)
    + txt(1320, 645, 23, "کد ثابت · نمونه اعتباری · لات مشخص", ST, FA_B, "end")
    + f'<rect x="0" y="754" width="1440" height="6" fill="{GD}"/>')

add(f"{D}/LOOMA_Web_ProductCard_v1.0.svg",
    head(500, 680, "LOOMA product card component",
         "Product card: 4:5 image area, availability badge, SKU in mono, price and CTA.",
         defs=weave_def("pc", None, CY, "#E4D7B8", CY))
    + f'<rect width="500" height="680" fill="{WH}"/>'
    + f'<rect x="16" y="16" width="468" height="360" fill="url(#pc)" opacity="0.5"/>'
    + f'<rect x="16" y="16" width="468" height="360" fill="none" stroke="{HL}" stroke-width="2"/>'
    + mono(180, 126, 140, CY, extra='fill-opacity="0.18"')
    + f'<rect x="324" y="32" width="144" height="42" rx="8" fill="{SU}"/>'
    + txt(396, 61, 21, "نمونه موجود", WH, FA_B, "middle", 700)
    + txt(468, 445, 35, "کرپ مانتویی", CY, FA_D, "end", 700)
    + txt(32, 445, 24, "LM-FB-2418", ST, MONO_F, "start", 500, 1, 'direction="ltr"')
    + txt(468, 490, 23, "عرض ۱۵۰ · سرمه‌ای · ۴۰ متر طاقه", ST, FA_B, "end")
    + txt(468, 550, 29, "۲۵۰٬۰۰۰ تومان / متر", CY, FA_B, "end", 700)
    + f'<rect x="32" y="580" width="436" height="64" rx="10" fill="{CY}"/>'
    + txt(250, 622, 25, "مشاهده و سفارش", IV, FA_B, "middle", 700)
    + f'<rect x="1" y="1" width="498" height="678" rx="12" fill="none" stroke="{HL}" stroke-width="2"/>')

add(f"{D}/LOOMA_Web_ProductDetail_v1.0.svg",
    head(1440, 980, "LOOMA product detail page (desktop PDP)",
         "Desktop PDP artboard: gallery, spec table, lot-warning alert, meter/roll toggle, price and dual CTAs. Sample data.",
         defs=weave_def("pdp", None, CY, "#E4D7B8", CY))
    + _web_header()
    + txt(1400, 178, 19, "خانه / پارچه مانتویی / کرپ مانتویی", ST, FA_B, "end")
    + f'<rect x="60" y="210" width="620" height="560" fill="url(#pdp)" opacity="0.5"/>'
    + f'<rect x="60" y="210" width="620" height="560" fill="none" stroke="{HL}" stroke-width="3"/>'
    + "".join(f'<rect x="{60+i*158}" y="792" width="142" height="104" fill="url(#pdp)" opacity="0.5" stroke="{"#143632" if i==0 else HL}" stroke-width="{3 if i==0 else 2}"/>' for i in range(4))
    + txt(1400, 272, 54, "کرپ مانتویی", CY, FA_D, "end", 700)
    + f'<rect x="1208" y="192" width="192" height="42" fill="#FBF8F1" stroke="{HL}" stroke-width="2"/>'
    + txt(1304, 222, 24, "LM-FB-2418", CH, MONO_F, "middle", 500, 1, 'direction="ltr"')
    + "".join(txt(1400, y, 23, lab, ST, FA_B, "end", 600)
              + (txt(1170, y, 24, val, CH, MONO_F, "end", 500, 0, 'direction="ltr"') if lat
                 else txt(1170, y, 24, val, CH, FA_B, "end", 400, None, 'direction="rtl"'))
              for y, lab, val, lat in [(332, "جنس", "کرپ مانتویی [نمونه]", False), (384, "رنگ", "سرمه‌ای", False),
                                       (436, "عرض مفید", "150 CM", True), (488, "گرماژ", "— تأیید نشده", False),
                                       (540, "لات فعلی", "L-1404-07", True)])
    + f'<rect x="740" y="575" width="660" height="88" fill="#FBF3E2" stroke="{WA}" stroke-width="2"/>'
    + txt(1370, 615, 24, "اختلاف لات محتمل است — پیش از برش تأیید کنید", WA, FA_B, "end", 700)
    + txt(1370, 650, 21, "نمونه ۲۰×۲۰ پیش از خرید، لات فعلی را قطعی می‌کند", CH, FA_B, "end")
    + f'<rect x="1200" y="688" width="200" height="60" rx="10" fill="{CY}"/>'
    + txt(1300, 727, 23, "خرید متری", IV, FA_B, "middle", 700)
    + f'<rect x="985" y="688" width="200" height="60" rx="10" fill="none" stroke="{CY}" stroke-width="3"/>'
    + txt(1085, 727, 23, "خرید طاقه‌ای", CY, FA_B, "middle", 700)
    + txt(1400, 812, 40, "۲۵۰٬۰۰۰ تومان / متر", CY, FA_B, "end", 700)
    + f'<rect x="1020" y="845" width="380" height="64" rx="10" fill="{CY}"/>'
    + txt(1210, 887, 25, "افزودن به سبد خرید", IV, FA_B, "middle", 700)
    + f'<rect x="745" y="845" width="260" height="64" rx="10" fill="none" stroke="{GD}" stroke-width="3"/>'
    + txt(875, 887, 24, "سفارش نمونه ۲۰×۲۰", CY, FA_B, "middle", 700)
    + txt(1400, 955, 21, "هزینه نمونه در سفارش اول کسر می‌شود · تحویل پس از تأیید لات", ST, FA_B, "end"))

add(f"{D}/LOOMA_Web_MobileHeader_v1.0.svg",
    head(390, 200, "LOOMA mobile header",
         "Mobile header: B2B strip, monogram lockup, search pill with SKU support.")
    + f'<rect width="390" height="200" fill="{IV}"/>'
    + f'<rect x="0" y="0" width="390" height="34" fill="{CY}"/>'
    + txt(370, 23, 14, "فروش عمده — کاتالوگ همکاران", IV, FA_B, "end")
    + mono(320, 50, 46, CY)
    + txt(304, 86, 29, "LOOMA", CY, LT_D, "end", 800, 2)
    + f'<circle cx="48" cy="72" r="17" fill="none" stroke="{CY}" stroke-width="4"/>'
    + f'<line x1="61" y1="85" x2="74" y2="98" stroke="{CY}" stroke-width="4"/>'
    + f'<rect x="16" y="126" width="358" height="52" rx="26" fill="{WH}" stroke="{HL}" stroke-width="2"/>'
    + txt(348, 160, 17, "جست‌وجو با کد کالا…", ST, FA_B, "end"))

add(f"{D}/LOOMA_Web_MobileProduct_v1.0.svg",
    head(390, 844, "LOOMA mobile product page",
         "Mobile PDP artboard: image, spec rows and sticky purchase bar. Sample data.",
         defs=weave_def("mp", None, CY, "#E4D7B8", CY))
    + f'<rect width="390" height="844" fill="{IV}"/>'
    + mono(322, 22, 46, CY)
    + txt(306, 58, 28, "LOOMA", CY, LT_D, "end", 800, 2)
    + f'<rect x="16" y="110" width="358" height="370" fill="url(#mp)" opacity="0.5"/>'
    + f'<rect x="16" y="110" width="358" height="370" fill="none" stroke="{HL}" stroke-width="2"/>'
    + f'<rect x="236" y="126" width="122" height="38" rx="8" fill="{SU}"/>'
    + txt(297, 152, 19, "نمونه موجود", WH, FA_B, "middle", 700)
    + txt(358, 532, 31, "کرپ مانتویی", CY, FA_D, "end", 700)
    + txt(16, 532, 19, "LM-FB-2418", ST, MONO_F, "start", 500, 1, 'direction="ltr"')
    + "".join(txt(358, y, 20, lab, ST, FA_B, "end", 600)
              + (txt(210, y, 21, val, CH, MONO_F, "end", 500, 0, 'direction="ltr"') if lat
                 else txt(210, y, 21, val, CH, FA_B, "end", 400, None, 'direction="rtl"'))
              for y, lab, val, lat in [(578, "رنگ", "سرمه‌ای", False), (622, "عرض مفید", "150 CM", True),
                                       (666, "لات فعلی", "L-1404-07", True)])
    + txt(358, 722, 27, "۲۵۰٬۰۰۰ تومان / متر", CY, FA_B, "end", 700)
    + f'<rect x="0" y="756" width="390" height="88" fill="{CY}"/>'
    + f'<rect x="204" y="772" width="170" height="56" rx="10" fill="{GD}"/>'
    + txt(289, 809, 21, "افزودن به سبد", CY_A, FA_B, "middle", 700)
    + f'<rect x="16" y="772" width="170" height="56" rx="10" fill="none" stroke="{IV}" stroke-width="2"/>'
    + txt(101, 809, 20, "نمونه ۲۰×۲۰", IV, FA_B, "middle", 700))

add(f"{D}/LOOMA_DigitalCatalog_Cover_{VER}.svg",
    head(1080, 1350, "LOOMA digital catalog cover",
         "1080x1350 digital/WhatsApp catalog cover with QR placeholder (replace with a real link code).",
         defs=weave_def("dc", None, GD, "#8A6D2F"))
    + f'<rect width="1080" height="1350" fill="{CY}"/>'
    + f'<rect x="0" y="1060" width="1080" height="290" fill="url(#dc)" opacity="0.45"/>'
    + mono(390, 180, 300, GD)
    + txt(540, 640, 112, "LOOMA", IV, LT_D, "middle", 800, 18)
    + f'<rect x="390" y="685" width="300" height="5" fill="{GD}"/>'
    + txt(540, 800, 74, "کاتالوگ دیجیتال", IV, FA_D, "middle", 700)
    + txt(540, 872, 36, "DIGITAL CATALOG", GD, LT_D, "middle", 600, 8)
    + txt(540, 952, 34, "پارچه متری و طاقه‌ای · روسری ژاکارد · فروش عمده", "#D8CDB2", FA_B, "middle")
    + qr_placeholder(420, 1010, 230)
    + txt(540, 1305, 31, "برای دریافت کاتالوگ عمده اسکن کنید", IV, FA_B, "middle", 600))


def main():
    for rel, content in FILES.items():
        path = OUT / Path(rel).relative_to("assets")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
    print(f"Wrote {len(FILES)} SVG files under {OUT}")


if __name__ == "__main__":
    main()
