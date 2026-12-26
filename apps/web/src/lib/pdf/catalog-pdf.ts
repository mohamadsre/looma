/**
 * Server-side PDF generation for product spec sheets and the fabric
 * catalogue (pdf-lib + Vazirmatn + arabic-reshaper).
 *
 * Persian text needs shaping before pdf-lib can draw it: pdf-lib draws
 * glyphs in the order given and performs no bidi/shaping. We reshape each
 * Arabic-script run to its presentation forms, reverse runs at the token
 * level, and keep Latin/digit runs in logical (LTR) order. Verified
 * visually against rendered output — do not "simplify" this pipeline.
 *
 * Content rules (same as the storefront): only real DB values are printed;
 * unverified data stays absent; stock wording never presents supplier
 * offers as warehouse stock.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PDFDocument, rgb, type PDFImage, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import QRCode from 'qrcode';
import fontkit from '@pdf-lib/fontkit';
import arabicReshaperPkg from 'arabic-reshaper';
import { formatDateFa, formatDateTimeFa, formatNumber, formatQuantity } from '@/lib/format';
import { SITE } from '@/lib/site';
import type { SellingUnit } from '@/modules/catalog/types';
import type { CatalogProduct } from '@/modules/catalog/service';
import { SELLING_UNIT_LABELS_FA, supplySourceLabel } from '@/modules/catalog/types';
import type { AvailabilityStatus } from '@/modules/inventory/types';
import type { SellableStock } from '@/modules/inventory/service';

const { convertArabic } = arabicReshaperPkg as unknown as {
  convertArabic: (text: string) => string;
};

/* ------------------------------------------------------------------ */
/* Persian shaping                                                     */
/* ------------------------------------------------------------------ */

const LETTER_RUN = /[\u0621-\u064A\u064B-\u0652\u0671-\u06D3\u200C]+/g;
const FA_DIGIT_RUN = /[\u0660-\u066C\u06F0-\u06F9]+/g;

function tokenVisual(token: string): string {
  // Latin runs (SKU, GSM, URLs) stay exactly as-is.
  if (/[A-Za-z]/.test(token)) return token;
  type Seg = { kind: 'letters' | 'digits' | 'other'; text: string };
  const segs: Seg[] = [];
  const re = new RegExp(`${LETTER_RUN.source}|${FA_DIGIT_RUN.source}|[0-9]+|.`, 'g');
  for (const m of token.matchAll(re)) {
    const t = m[0];
    if (/^[\u0621-\u064A\u064B-\u0652\u0671-\u06D3\u200C]+$/.test(t)) segs.push({ kind: 'letters', text: t });
    else if (/^[\u0660-\u066C\u06F0-\u06F9]+$/.test(t) || /^[0-9]+$/.test(t)) segs.push({ kind: 'digits', text: t });
    else segs.push({ kind: 'other', text: t });
  }
  // Merge adjacent digit segments and move a trailing percent sign to the
  // visual start of the number («٪۱۰۰» not «۱۰۰٪»).
  const merged: Seg[] = [];
  for (const s of segs) {
    const last = merged[merged.length - 1];
    if (s.kind === 'digits' && last?.kind === 'digits') last.text += s.text;
    else merged.push({ ...s });
  }
  for (const s of merged) {
    if (s.kind === 'digits') s.text = s.text.replace(/^(.+?)([\u066A%])$/, '$2$1');
  }
  return merged
    .reverse()
    .map((s) => (s.kind === 'letters' ? convertArabic(s.text) : s.text))
    .join('');
}

/** Logical-order Persian string -> visual-order string for left-to-right drawing. */
export function faVisual(text: string): string {
  const tokens = String(text).split(/\s+/).filter(Boolean);
  return tokens.map(tokenVisual).reverse().join(' ');
}

/* ------------------------------------------------------------------ */
/* Fonts / page scaffolding                                            */
/* ------------------------------------------------------------------ */

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 48;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_MIN_Y = 72;

const CYPRUS = rgb(20 / 255, 54 / 255, 50 / 255);
const IVORY = rgb(244 / 255, 239 / 255, 230 / 255);
const IVORY_TINT = rgb(0.973, 0.953, 0.914);
const GOLD = rgb(196 / 255, 155 / 255, 75 / 255);
const CHARCOAL = rgb(26 / 255, 29 / 255, 28 / 255);
const STONE = rgb(98 / 255, 101 / 255, 99 / 255);
const HAIRLINE = rgb(0.85, 0.84, 0.8);

type FontSet = { regular: PDFFont; bold: PDFFont; medium: PDFFont };

let fontBytesCache: { regular: Buffer; bold: Buffer; medium: Buffer } | null = null;
function loadFontBytes() {
  if (!fontBytesCache) {
    const dir = join(process.cwd(), 'src/lib/pdf-fonts');
    fontBytesCache = {
      regular: readFileSync(join(dir, 'Vazirmatn-Regular.ttf')),
      bold: readFileSync(join(dir, 'Vazirmatn-Bold.ttf')),
      medium: readFileSync(join(dir, 'Vazirmatn-Medium.ttf')),
    };
  }
  return fontBytesCache;
}

async function embedFonts(doc: PDFDocument): Promise<FontSet> {
  doc.registerFontkit(fontkit);
  const bytes = loadFontBytes();
  const [regular, bold, medium] = await Promise.all([
    doc.embedFont(bytes.regular, { subset: true }),
    doc.embedFont(bytes.bold, { subset: true }),
    doc.embedFont(bytes.medium, { subset: true }),
  ]);
  return { regular, bold, medium };
}

type Ctx = {
  doc: PDFDocument;
  fonts: FontSet;
  page: PDFPage;
  y: number;
  bandTitle: string;
};

function drawBand(ctx: Ctx, title: string) {
  const { page, fonts } = ctx;
  page.drawRectangle({ x: 0, y: PAGE_H - 58, width: PAGE_W, height: 58, color: CYPRUS });
  page.drawRectangle({ x: 0, y: PAGE_H - 61, width: PAGE_W, height: 3, color: GOLD });
  drawFa(page, title, PAGE_W - MARGIN, PAGE_H - 37, fonts.bold, 15, IVORY);
  page.drawText('LOOMA', {
    x: MARGIN,
    y: PAGE_H - 36,
    size: 13,
    font: fonts.bold,
    color: IVORY,
  });
}

function newPage(ctx: Ctx) {
  ctx.page = ctx.doc.addPage([PAGE_W, PAGE_H]);
  drawBand(ctx, ctx.bandTitle);
  ctx.y = PAGE_H - 58 - 34;
}

function ensureSpace(ctx: Ctx, needed: number) {
  if (ctx.y - needed < FOOTER_MIN_Y) newPage(ctx);
}

/* ------------------------------------------------------------------ */
/* Text helpers                                                        */
/* ------------------------------------------------------------------ */

function drawFa(
  page: PDFPage,
  text: string,
  xRight: number,
  yBaseline: number,
  font: PDFFont,
  size: number,
  color: RGB,
) {
  const visual = faVisual(text);
  const w = font.widthOfTextAtSize(visual, size);
  page.drawText(visual, { x: xRight - w, y: yBaseline, size, font, color });
}

function drawFaLeft(
  page: PDFPage,
  text: string,
  xLeft: number,
  yBaseline: number,
  font: PDFFont,
  size: number,
  color: RGB,
) {
  page.drawText(faVisual(text), { x: xLeft, y: yBaseline, size, font, color });
}

function wrapFaLines(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  if (!text) return [];
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  const fits = (s: string) => font.widthOfTextAtSize(faVisual(s), size) <= maxWidth;
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (fits(trial) || !current) {
      if (!current && !fits(word)) {
        // Single over-long word: hard-break by characters.
        let chunk = '';
        for (const ch of word) {
          if (chunk && !fits(chunk + ch)) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = trial;
      }
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawFaWrapped(
  ctx: Ctx,
  text: string,
  opts: { xRight?: number; maxWidth: number; font: PDFFont; size: number; color: RGB; lineHeight: number },
): number {
  const lines = wrapFaLines(text, opts.font, opts.size, opts.maxWidth);
  const xRight = opts.xRight ?? PAGE_W - MARGIN;
  lines.forEach((line, i) => {
    ctx.y -= i === 0 ? 0 : opts.lineHeight;
    drawFa(ctx.page, line, xRight, ctx.y, opts.font, opts.size, opts.color);
  });
  if (lines.length > 0) ctx.y -= opts.lineHeight;
  return lines.length;
}

/* ------------------------------------------------------------------ */
/* Product content                                                     */
/* ------------------------------------------------------------------ */

export type PdfTierRow = {
  audience: string;
  unit: string;
  minQty: number;
  priceToman: number;
};

export type PdfContactInfo = {
  whatsappNumber?: string | null;
  instagram?: string | null;
};

const AUDIENCE_ORDER: Record<string, number> = { retail: 0, professional: 1, wholesale: 2 };
const AUDIENCE_LABELS_FA: Record<string, string> = {
  retail: 'خرده‌فروشی',
  professional: 'حرفه‌ای (خیاط/مزون)',
  wholesale: 'عمده‌فروشی',
};

function unitLabel(unit: string): string {
  return SELLING_UNIT_LABELS_FA[unit as SellingUnit] ?? unit;
}

function sellingUnitsOf(p: CatalogPdfProduct): SellingUnit[] {
  const raw: unknown = p.sellingUnits;
  if (!Array.isArray(raw)) return [];
  return raw.filter((u): u is SellingUnit => typeof u === 'string');
}

function sellableText(p: CatalogProduct, sellable?: SellableStock | null): string {
  if (!sellable || sellable.sellableQty <= 0) return '';
  const units = sellingUnitsOf(p);
  const unitFa = units[0] ? unitLabel(units[0]) : '';
  const parts: string[] = [];
  if (sellable.physicalQty > 0) parts.push(`انبار لوما: ${formatQuantity(sellable.physicalQty, unitFa)}`);
  if (sellable.supplierQty > 0) parts.push(`تأمین‌کننده تأییدشده: ${formatQuantity(sellable.supplierQty, unitFa)}`);
  return ` قابل تأمین: ${formatQuantity(sellable.sellableQty, unitFa)} (${parts.join(' · ')})`;
}

function availabilityText(p: CatalogProduct, sellable?: SellableStock | null): string {
  const status: AvailabilityStatus = p.availability.status;
  const units = sellingUnitsOf(p);
  const qty =
    p.availability.physicalQty != null && units[0]
      ? ` — ${formatQuantity(p.availability.physicalQty, unitLabel(units[0]))} موجودی تأییدشده`
      : '';
  const extra = sellableText(p, sellable);
  switch (status) {
    case 'available':
      return `موجود در انبار لوما (پس از کنترل کیفیت)${qty}${extra}`;
    case 'limited':
      return `موجودی محدود در انبار لوما؛ پیش از ثبت سفارش با فروش تأیید شود${qty}${extra}`;
    case 'supplier_confirmation':
      return `در انتظار تأیید تأمین‌کننده — موجودی انبار اعلام نشده است و فروش پس از تأیید انجام می‌شود${extra}`;
    case 'made_to_order':
      return `تولید یا تأمین سفارشی — پس از ثبت سفارش و تأیید فروش انجام می‌شود${extra}`;
    default:
      return `در حال حاضر ناموجود — برای اطلاع از زمان تأمین با فروش در تماس باشید${extra}`;
  }
}

export type CatalogPdfProduct = Pick<
  CatalogProduct,
  | 'sku' | 'slug' | 'nameFa' | 'brandName' | 'supplySourceType' | 'composition'
  | 'widthCm' | 'gsm' | 'weightGrams' | 'weaveType' | 'colorFa' | 'colorCode'
  | 'pattern' | 'texture' | 'applicationFa' | 'originCountry' | 'moq'
  | 'sellingUnits' | 'sampleAvailable' | 'careInstructionsFa' | 'techSpecs'
>;

function techSpecRows(p: CatalogPdfProduct): [string, string][] {
  const raw: unknown = p.techSpecs;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [];
  return Object.entries(raw as Record<string, unknown>)
    .filter(([, v]) => typeof v === 'string' || typeof v === 'number')
    .map(([k, v]) => [k, String(v)] as [string, string]);
}

function specRows(p: CatalogPdfProduct): [string, string][] {
  const units = sellingUnitsOf(p);
  const colorLine =
    [p.colorFa, p.colorCode ? `کد رنگ: ${p.colorCode}` : null].filter(Boolean).join(' — ') || null;
  const unitsLine = units.map((u) => unitLabel(u)).join('، ') || null;
  const rows: [string, string | null][] = [
    ['ترکیب الیاف', p.composition],
    ['عرض پارچه', p.widthCm != null ? `${formatNumber(p.widthCm)} سانتی‌متر` : null],
    ['وزن (GSM)', p.gsm != null ? formatNumber(p.gsm) : null],
    ['وزن هر متر', p.weightGrams != null ? `${formatNumber(p.weightGrams)} گرم` : null],
    ['نوع بافت', p.weaveType],
    ['رنگ', colorLine],
    ['طرح', p.pattern],
    ['بافت / پرداخت', p.texture],
    ['کاربرد', p.applicationFa],
    ['کشور مبدأ (تأییدشده)', p.originCountry],
    ['برند / تولیدکننده', p.brandName],
    ['منشأ تأمین', supplySourceLabel(p.supplySourceType)],
    ['واحدهای فروش', unitsLine],
    ['حداقل سفارش', `${formatNumber(p.moq)}${units[0] ? ` ${unitLabel(units[0])}` : ''}`],
    ['نمونه', p.sampleAvailable ? 'قابل سفارش' : null],
    ['مراقبت از پارچه', p.careInstructionsFa],
    ...techSpecRows(p),
  ];
  return rows.filter((r): r is [string, string] => typeof r[1] === 'string' && r[1].length > 0);
}

function sectionTitle(ctx: Ctx, title: string) {
  ensureSpace(ctx, 40);
  drawFa(ctx.page, title, PAGE_W - MARGIN, ctx.y, ctx.fonts.bold, 13.5, CYPRUS);
  ctx.page.drawRectangle({ x: PAGE_W - MARGIN - 42, y: ctx.y - 9, width: 42, height: 2.5, color: GOLD });
  ctx.y -= 28;
}

function availabilityBox(ctx: Ctx, p: CatalogProduct, sellable?: SellableStock | null) {
  const text = availabilityText(p, sellable);
  const lines = wrapFaLines(text, ctx.fonts.bold, 11.5, CONTENT_W - 28);
  const boxH = lines.length * 19 + 18;
  ensureSpace(ctx, boxH + 10);
  const top = ctx.y + 8;
  ctx.page.drawRectangle({ x: MARGIN, y: top - boxH, width: CONTENT_W, height: boxH, color: IVORY_TINT });
  ctx.page.drawRectangle({ x: PAGE_W - MARGIN - 4, y: top - boxH, width: 4, height: boxH, color: GOLD });
  lines.forEach((line, i) => {
    drawFa(ctx.page, line, PAGE_W - MARGIN - 14, top - 20 - i * 19, ctx.fonts.bold, 11.5, CHARCOAL);
  });
  ctx.y = top - boxH - 14;
}

function specTable(ctx: Ctx, rows: [string, string][]) {
  const labelW = 158;
  const valueRight = PAGE_W - MARGIN - labelW - 10;
  const valueW = CONTENT_W - labelW - 10;
  for (const [label, value] of rows) {
    const valueLines = wrapFaLines(value, ctx.fonts.regular, 11.5, valueW);
    const rowH = Math.max(1, valueLines.length) * 18 + 8;
    ensureSpace(ctx, rowH + 4);
    drawFa(ctx.page, label, PAGE_W - MARGIN, ctx.y, ctx.fonts.bold, 11.5, CHARCOAL);
    valueLines.forEach((line, i) => {
      drawFa(ctx.page, line, valueRight, ctx.y - i * 18, ctx.fonts.regular, 11.5, CHARCOAL);
    });
    ctx.y -= rowH;
    ctx.page.drawLine({
      start: { x: MARGIN, y: ctx.y + 3 },
      end: { x: PAGE_W - MARGIN, y: ctx.y + 3 },
      thickness: 0.75,
      color: HAIRLINE,
    });
  }
}

function tierTable(ctx: Ctx, tiers: PdfTierRow[]) {
  sectionTitle(ctx, 'جدول قیمت');
  ensureSpace(ctx, 90);
  drawFaWrapped(ctx, 'قیمت‌ها به تومان و به ازای واحد فروش درج شده‌اند. قیمت نهایی بر اساس نوع حساب کاربری و مقدار سفارش، در سبد خرید محاسبه می‌شود؛ خرید عمده و حرفه‌ای پس از تأیید حساب تجاری فعال است.', {
    maxWidth: CONTENT_W,
    font: ctx.fonts.regular,
    size: 10,
    color: STONE,
    lineHeight: 16,
  });
  ctx.y -= 4;

  const sorted = [...tiers].sort((a, b) => {
    const ao = AUDIENCE_ORDER[a.audience] ?? 9;
    const bo = AUDIENCE_ORDER[b.audience] ?? 9;
    if (ao !== bo) return ao - bo;
    if (a.unit !== b.unit) return a.unit.localeCompare(b.unit);
    return a.minQty - b.minQty;
  });

  if (sorted.length === 0) {
    drawFa(ctx.page, 'قیمت این کالا پس از استعلام از فروش اعلام می‌شود.', PAGE_W - MARGIN, ctx.y, ctx.fonts.regular, 11.5, STONE);
    ctx.y -= 22;
    return;
  }

  // Columns from the right: audience | unit | min qty | price
  const cols = [
    { title: 'نوع مشتری', right: PAGE_W - MARGIN, w: 170 },
    { title: 'واحد فروش', right: PAGE_W - MARGIN - 170, w: 90 },
    { title: 'حداقل مقدار', right: PAGE_W - MARGIN - 260, w: 100 },
    { title: 'قیمت (تومان)', right: PAGE_W - MARGIN - 360, w: 139 },
  ];
  const ROW_H = 23;

  const drawHeader = () => {
    ctx.page.drawRectangle({ x: MARGIN, y: ctx.y - ROW_H, width: CONTENT_W, height: ROW_H, color: CYPRUS });
    for (const c of cols) {
      drawFa(ctx.page, c.title, c.right - 10, ctx.y - 16, ctx.fonts.bold, 11.5, IVORY);
    }
    ctx.y -= ROW_H;
  };

  ensureSpace(ctx, ROW_H * 2 + 4);
  drawHeader();
  sorted.forEach((t, i) => {
    ensureSpace(ctx, ROW_H + 4);
    if (ctx.y === PAGE_H - 58 - 34) drawHeader(); // fresh page after overflow: repeat header
    const top = ctx.y;
    if (i % 2 === 1) {
      ctx.page.drawRectangle({ x: MARGIN, y: top - ROW_H, width: CONTENT_W, height: ROW_H, color: IVORY_TINT });
    }
    const cells = [
      AUDIENCE_LABELS_FA[t.audience] ?? t.audience,
      unitLabel(t.unit),
      formatNumber(t.minQty),
      formatNumber(t.priceToman),
    ];
    cells.forEach((cell, ci) => {
      drawFa(ctx.page, cell, cols[ci].right - 10, top - 16, ci === 0 ? ctx.fonts.medium : ctx.fonts.regular, 11.5, CHARCOAL);
    });
    ctx.y -= ROW_H;
    ctx.page.drawLine({
      start: { x: MARGIN, y: ctx.y },
      end: { x: PAGE_W - MARGIN, y: ctx.y },
      thickness: 0.75,
      color: HAIRLINE,
    });
  });
}

function drawProductBlock(ctx: Ctx, p: CatalogProduct, tiers: PdfTierRow[], sellable?: SellableStock | null) {
  // Product name (wrapped, bold)
  const nameLines = wrapFaLines(p.nameFa, ctx.fonts.bold, 18, CONTENT_W);
  ensureSpace(ctx, nameLines.length * 26 + 60);
  nameLines.forEach((line) => {
    drawFa(ctx.page, line, PAGE_W - MARGIN, ctx.y, ctx.fonts.bold, 18, CHARCOAL);
    ctx.y -= 26;
  });

  // Category + SKU subline
  const subParts = [p.categoryNameFa, `کد کالا: ${p.sku}`].filter(Boolean).join(' | ');
  drawFa(ctx.page, subParts, PAGE_W - MARGIN, ctx.y, ctx.fonts.medium, 11.5, STONE);
  ctx.y -= 22;

  if (p.isDemo) {
    drawFa(ctx.page, 'کالای نمایشی (DEMO)', PAGE_W - MARGIN, ctx.y, ctx.fonts.bold, 11.5, GOLD);
    ctx.y -= 20;
  }

  availabilityBox(ctx, p, sellable);

  sectionTitle(ctx, 'مشخصات فنی');
  const rows = specRows(p);
  if (rows.length > 0) specTable(ctx, rows);
  else {
    drawFa(ctx.page, 'مشخصات فنی این کالا در حال تکمیل است.', PAGE_W - MARGIN, ctx.y, ctx.fonts.regular, 11.5, STONE);
    ctx.y -= 22;
  }

  ctx.y -= 10;
  tierTable(ctx, tiers);
}

/* ------------------------------------------------------------------ */
/* Footers                                                             */
/* ------------------------------------------------------------------ */

function siteHost(): string {
  return SITE.url.replace(/^https?:\/\//, '').replace(/\/+$/, '');
}

function stampFooters(doc: PDFDocument, fonts: FontSet, docLabel: string) {
  const pages = doc.getPages();
  const total = pages.length;
  const today = formatDateFa(new Date());
  pages.forEach((page, i) => {
    page.drawLine({
      start: { x: MARGIN, y: 54 },
      end: { x: PAGE_W - MARGIN, y: 54 },
      thickness: 0.75,
      color: HAIRLINE,
    });
    drawFa(page, docLabel, PAGE_W - MARGIN, 40, fonts.regular, 9.5, STONE);
    page.drawText(siteHost(), { x: MARGIN, y: 40, size: 9.5, font: fonts.regular, color: STONE });
    if (total > 1) {
      const label = `صفحه ${formatNumber(i + 1)} از ${formatNumber(total)}`;
      const visual = faVisual(label);
      const w = fonts.regular.widthOfTextAtSize(visual, 9.5);
      page.drawText(visual, { x: (PAGE_W - w) / 2, y: 40, size: 9.5, font: fonts.regular, color: STONE });
    } else {
      const label = `تاریخ تهیه: ${today}`;
      const visual = faVisual(label);
      const w = fonts.regular.widthOfTextAtSize(visual, 9.5);
      page.drawText(visual, { x: (PAGE_W - w) / 2, y: 40, size: 9.5, font: fonts.regular, color: STONE });
    }
  });
}

/* ------------------------------------------------------------------ */
/* Public generators                                                   */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------ product catalog (Phase I) */
/*
 * Per-product digital catalog: cover with brand logo + selected-color hero
 * image, full specs, QR to the live product page. Owner decision: the
 * catalog carries NO sales section — prices and stock live on the PDP
 * (live DB values), so a downloaded catalog never implies per-color
 * pricing/stock that the system does not track. The downloaded file is a
 * snapshot stamped with its generation time.
 */

export type ProductCatalogPdfInput = {
  product: CatalogPdfProduct;
  categoryNameFa: string | null;
  variant: { nameFa: string; colorCode: string | null } | null;
  hero: { url: string; altFa: string | null } | null;
  galleryImages: { url: string; altFa: string | null }[];
  contact: PdfContactInfo;
  generatedAt: Date;
};

const logoBytesCache = new Map<string, Buffer>();
function loadLogoBytes(file = 'logo-primary.png'): Buffer | null {
  const cached = logoBytesCache.get(file);
  if (cached) return cached;
  try {
    const bytes = readFileSync(join(process.cwd(), 'src/lib/pdf-assets', file));
    logoBytesCache.set(file, bytes);
    return bytes;
  } catch {
    return null;
  }
}

/** Fetch + embed a JPG/PNG image; SVG/WebP or any failure yields null (graceful). */
async function fetchImageEmbed(doc: PDFDocument, url: string): Promise<PDFImage | null> {
  try {
    const absolute =
      url.startsWith('http://') || url.startsWith('https://') ? url : new URL(url, SITE.url).toString();
    const res = await fetch(absolute, { signal: AbortSignal.timeout(6000), redirect: 'follow' });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > 3 * 1024 * 1024) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8) return await doc.embedJpg(buf);
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return await doc.embedPng(buf);
    return null;
  } catch {
    return null;
  }
}

function drawImageContain(page: PDFPage, img: PDFImage, box: { x: number; yTop: number; w: number; h: number }) {
  const scale = Math.min(box.w / img.width, box.h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  page.drawImage(img, {
    x: box.x + (box.w - dw) / 2,
    y: box.yTop - (box.h - dh) / 2 - dh,
    width: dw,
    height: dh,
  });
}

function hexColor(hex: string | null): RGB | null {
  if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return null;
  return rgb(
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  );
}

export async function generateProductCatalogPdf(input: ProductCatalogPdfInput): Promise<Uint8Array> {
  const { product, variant, hero, contact, generatedAt } = input;
  const doc = await PDFDocument.create();
  doc.setTitle(`کاتالوگ ${product.nameFa} | LOOMA`);
  doc.setAuthor('LOOMA');
  doc.setSubject('کاتالوگ دیجیتال محصول');
  doc.setKeywords([product.sku, 'LOOMA', 'پارچه', 'کاتالوگ']);
  doc.setCreator('LOOMA');
  const fonts = await embedFonts(doc);
  const ctx: Ctx = { doc, fonts, page: doc.addPage([PAGE_W, PAGE_H]), y: 0, bandTitle: 'کاتالوگ اختصاصی محصول' };
  const { page } = ctx;

  // Cover band with brand logo.
  const BAND_H = 118;
  page.drawRectangle({ x: 0, y: PAGE_H - BAND_H, width: PAGE_W, height: BAND_H, color: CYPRUS });
  page.drawRectangle({ x: 0, y: PAGE_H - BAND_H - 3, width: PAGE_W, height: 3, color: GOLD });
  const logoBytes = loadLogoBytes('logo-monogram-white.png');
  if (logoBytes) {
    const logo = await doc.embedPng(logoBytes);
    const logoH = 58;
    const logoW = (logo.width / logo.height) * logoH;
    page.drawImage(logo, { x: PAGE_W - MARGIN - logoW, y: PAGE_H - BAND_H + (BAND_H - logoH) / 2, width: logoW, height: logoH });
  } else {
    page.drawText('LOOMA', { x: PAGE_W - MARGIN - 90, y: PAGE_H - 68, size: 20, font: fonts.bold, color: IVORY });
  }
  page.drawText('LOOMA TEXTILES', { x: MARGIN, y: PAGE_H - 62, size: 10, font: fonts.medium, color: IVORY });
  ctx.y = PAGE_H - BAND_H - 40;

  // Hero image (selected color) or an honest empty placeholder.
  const heroBoxH = 300;
  ensureSpace(ctx, heroBoxH + 24);
  const heroTop = ctx.y;
  page.drawRectangle({ x: MARGIN, y: heroTop - heroBoxH, width: CONTENT_W, height: heroBoxH, color: IVORY_TINT, borderColor: HAIRLINE, borderWidth: 0.75 });
  const heroImg = hero ? await fetchImageEmbed(doc, hero.url) : null;
  if (heroImg) {
    drawImageContain(page, heroImg, { x: MARGIN, yTop: heroTop, w: CONTENT_W, h: heroBoxH });
  } else {
    drawFa(page, 'تصویر محصول ثبت نشده است', PAGE_W / 2 + 90, heroTop - heroBoxH / 2, fonts.medium, 12, STONE);
  }
  ctx.y = heroTop - heroBoxH - 28;

  // Title block: product name, SKU, collection, selected color.
  drawFa(page, product.nameFa, PAGE_W - MARGIN, ctx.y, fonts.bold, 21, CYPRUS);
  ctx.y -= 28;
  const collection = product.brandName || input.categoryNameFa;
  if (collection) {
    drawFa(page, collection, PAGE_W - MARGIN, ctx.y, fonts.medium, 12.5, STONE);
  }
  page.drawText(product.sku, { x: MARGIN, y: ctx.y - 1, size: 12, font: fonts.bold, color: STONE });
  ctx.y -= 24;
  if (variant) {
    const chip = hexColor(variant.colorCode);
    if (chip) {
      page.drawRectangle({ x: PAGE_W - MARGIN - 16, y: ctx.y - 3, width: 16, height: 16, color: chip, borderColor: HAIRLINE, borderWidth: 0.75 });
    }
    drawFa(page, `رنگ انتخاب‌شده: ${variant.nameFa}${variant.colorCode ? ` — کد رنگ: ${variant.colorCode}` : ''}`, PAGE_W - MARGIN - (chip ? 26 : 0), ctx.y + 1, fonts.bold, 12.5, CHARCOAL);
    ctx.y -= 24;
  }
  if (product.supplySourceType === 'looma_exclusive') {
    drawFa(page, 'تولید اختصاصی LOOMA', PAGE_W - MARGIN, ctx.y, fonts.bold, 11.5, GOLD);
    ctx.y -= 22;
  }
  page.drawLine({ start: { x: MARGIN, y: ctx.y }, end: { x: PAGE_W - MARGIN, y: ctx.y }, thickness: 1, color: GOLD });
  ctx.y -= 26;

  // Specs (sales terms like MOQ/sample are PDP concerns, not catalog content).
  sectionTitle(ctx, 'مشخصات محصول');
  const rows = specRows(product)
    .filter(([label]) => label !== 'حداقل سفارش' && label !== 'نمونه')
    .map(([label, value]) =>
      label === 'رنگ' && variant
        ? ([label, `${variant.nameFa}${variant.colorCode ? ` — کد رنگ: ${variant.colorCode}` : ''}`] as [string, string])
        : ([label, value] as [string, string]),
    );
  specTable(ctx, rows);
  ctx.y -= 10;

  // Additional color/product images as thumbnails (embeddable ones only;
  // a section of empty boxes would look broken, so it is skipped entirely).
  const thumbs = input.galleryImages.filter((g) => g.url !== hero?.url).slice(0, 3);
  const embeddedThumbs: PDFImage[] = [];
  for (const t of thumbs) {
    const img = await fetchImageEmbed(doc, t.url);
    if (img) embeddedThumbs.push(img);
  }
  if (embeddedThumbs.length > 0) {
    ensureSpace(ctx, 180);
    sectionTitle(ctx, 'تصاویر محصول');
    const gap = 12;
    const tw = (CONTENT_W - gap * (embeddedThumbs.length - 1)) / embeddedThumbs.length;
    const th = 118;
    let tx = PAGE_W - MARGIN - tw;
    for (const img of embeddedThumbs) {
      ctx.page.drawRectangle({ x: tx, y: ctx.y - th, width: tw, height: th, color: IVORY_TINT, borderColor: HAIRLINE, borderWidth: 0.75 });
      drawImageContain(ctx.page, img, { x: tx, yTop: ctx.y, w: tw, h: th });
      tx -= tw + gap;
    }
    ctx.y -= th + 22;
  }

  // Contact + QR to the live product page.
  sectionTitle(ctx, 'تماس و سفارش');
  ensureSpace(ctx, 170);
  const productUrl = `${SITE.url.replace(/\/+$/, '')}/products/${product.slug}`;
  const qrBuffer = await QRCode.toBuffer(productUrl, {
    width: 512,
    margin: 1,
    color: { dark: '#143632', light: '#FFFFFF' },
  });
  const qrImg = await doc.embedPng(qrBuffer);
  const qrSize = 104;
  ctx.page.drawImage(qrImg, { x: MARGIN, y: ctx.y - qrSize, width: qrSize, height: qrSize });
  const contactTextX = MARGIN + qrSize + 16;
  drawFaLeft(ctx.page, 'برای مشاهده و سفارش آنلاین اسکن کنید', contactTextX, ctx.y - 16, fonts.bold, 11.5, CHARCOAL);
  let contactY = ctx.y - 40;
  const contactLines: string[] = [`سایت لوما: ${siteHost()}`];
  if (contact.whatsappNumber) {
    const digits = contact.whatsappNumber.replace(/[^\d]/g, '');
    if (digits) contactLines.push(`واتس‌اپ فروش: +${digits}`);
  }
  if (contact.instagram) contactLines.push(`اینستاگرام لوما: ${contact.instagram}`);
  for (const line of contactLines) {
    drawFaLeft(ctx.page, line, contactTextX, contactY, fonts.medium, 11.5, STONE);
    contactY -= 20;
  }
  ctx.y = Math.min(ctx.y - qrSize, contactY) - 14;
  drawFa(ctx.page, `تاریخ تهیه کاتالوگ: ${formatDateTimeFa(generatedAt)}`, PAGE_W - MARGIN, ctx.y, fonts.regular, 10, STONE);
  ctx.y -= 20;

  stampFooters(doc, fonts, 'کاتالوگ اختصاصی محصول');
  return doc.save();
}

export async function generateCatalogPdf(
  items: { product: CatalogProduct; tiers: PdfTierRow[]; sellable?: SellableStock | null }[],
  opts: { categoryNameFa?: string | null; contact?: PdfContactInfo } = {},
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fonts = await embedFonts(doc);
  const ctx: Ctx = { doc, fonts, page: doc.addPage([PAGE_W, PAGE_H]), y: 0, bandTitle: 'کاتالوگ پارچه لوما' };

  // Cover band
  const { page } = ctx;
  page.drawRectangle({ x: 0, y: PAGE_H - 176, width: PAGE_W, height: 176, color: CYPRUS });
  page.drawRectangle({ x: 0, y: PAGE_H - 179, width: PAGE_W, height: 3, color: GOLD });
  page.drawText('LOOMA', { x: MARGIN, y: PAGE_H - 52, size: 15, font: fonts.bold, color: IVORY });
  drawFa(page, opts.categoryNameFa ? `کاتالوگ پارچه — ${opts.categoryNameFa}` : 'کاتالوگ پارچه لوما', PAGE_W - MARGIN, PAGE_H - 86, fonts.bold, 24, IVORY);
  drawFa(page, 'پارچه را دقیق انتخاب کنید؛ مطمئن تأمین کنید.', PAGE_W - MARGIN, PAGE_H - 120, fonts.medium, 13, IVORY);
  ctx.page = page;
  ctx.y = PAGE_H - 176 - 40;

  const infoRows: [string, string][] = [
    ['تاریخ تهیه کاتالوگ', formatDateFa(new Date())],
    ['تعداد کالاهای این کاتالوگ', `${formatNumber(items.length)} کالا`],
  ];
  if (opts.categoryNameFa) infoRows.push(['دسته‌بندی', opts.categoryNameFa]);
  specTable(ctx, infoRows);

  ctx.y -= 12;
  sectionTitle(ctx, 'راهنمای خواندن کاتالوگ');
  const guideLines = [
    'وضعیت موجودی: «موجود» یعنی موجودی تأییدشده انبار لوما پس از کنترل کیفیت. «در انتظار تأیید تأمین‌کننده» یعنی موجودی انبار اعلام نشده و فروش پس از تأیید فروش انجام می‌شود؛ «سفارشی‌ساز» یعنی تولید یا تأمین پس از ثبت سفارش.',
    'قیمت‌ها: خرده‌فروشی برای مشتریان عمومی، حرفه‌ای برای خیاطان و مزون‌های تأییدشده و عمده‌فروشی برای حساب‌های تجاری تأییدشده است. قیمت نهایی هر سفارش بر اساس نوع حساب و مقدار، در سبد خرید محاسبه می‌شود.',
    'برای سفارش عمده، استعلام قیمت اختصاصی یا سفارش از رول و کارتن، از بخش «خرید عمده» سایت یا پنل کاربری خود درخواست ثبت کنید.',
  ];
  for (const line of guideLines) {
    ensureSpace(ctx, 60);
    drawFaWrapped(ctx, line, { maxWidth: CONTENT_W, font: fonts.regular, size: 11.5, color: CHARCOAL, lineHeight: 19 });
    ctx.y -= 6;
  }

  const contact = opts.contact;
  const contactLines: string[] = [];
  if (contact?.whatsappNumber) {
    const digits = contact.whatsappNumber.replace(/[^\d]/g, '');
    if (digits) contactLines.push(`واتس‌اپ فروش: +${digits}`);
  }
  if (contact?.instagram) contactLines.push(`اینستاگرام لوما: ${contact.instagram}`);
  if (contactLines.length > 0) {
    ensureSpace(ctx, 50);
    sectionTitle(ctx, 'تماس با فروش');
    for (const line of contactLines) {
      drawFa(ctx.page, line, PAGE_W - MARGIN, ctx.y, fonts.medium, 12, CYPRUS);
      ctx.y -= 22;
    }
  }

  for (const { product, tiers, sellable } of items) {
    newPage(ctx);
    drawProductBlock(ctx, product, tiers, sellable);
  }

  stampFooters(doc, fonts, 'کاتالوگ پارچه لوما');
  return doc.save();
}
