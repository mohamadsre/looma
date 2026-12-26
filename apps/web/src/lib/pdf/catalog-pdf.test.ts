import { describe, expect, it } from 'vitest';
import { faVisual } from './catalog-pdf';

/**
 * Regression guard for the PDF Persian shaping pipeline.
 *
 * pdf-lib draws glyphs left-to-right in string order, so faVisual must
 * return VISUAL-order text: each word reshaped to presentation forms,
 * WORD/segment order reversed, but characters inside a word NOT reversed
 * (convertArabic already yields logical-order presentation forms) and
 * digit runs kept in logical order. The previous implementation also
 * reversed characters inside words, which mirrored every Persian string
 * in generated PDFs (caught by pixel comparison, 2026-12 catalog phase).
 * Do not "simplify" — see catalog-pdf.ts header.
 */
describe('faVisual (PDF Persian shaping)', () => {
  it('reshapes words and reverses word order only', () => {
    expect(faVisual('پارچه مبلی بافت درشت')).toBe("\ufea9\ufead\ufeb7\ufe96 \ufe91\ufe8e\ufed3\ufe96 \ufee3\ufe92\ufee0\ufbfd \ufb58\ufe8e\ufead\ufb7c\ufeea");
  });

  it('keeps Persian digit runs in logical (LTR) order', () => {
    const out = faVisual('عرض پارچه ۱۴۰ سانتی‌متر و وزن ۵۸۸ گرم');
    expect(out).toBe("\ufb94\ufeae\ufee1 \u06f5\u06f8\u06f8 \ufeed\ufeaf\ufee5 \ufeed \ufeb3\ufe8e\ufee7\ufe98\ufbfd\u200c\ufee3\ufe98\ufeae \u06f1\u06f4\u06f0 \ufb58\ufe8e\ufead\ufb7c\ufeea \ufecb\ufeae\ufebd");
    expect(out).toContain('۱۴۰');
    expect(out).not.toContain('۰۴۱');
    expect(out).toContain('۵۸۸');
  });

  it('places the percent sign visually before the number', () => {
    const out = faVisual('پلی‌استر ۷۰٪ / پنبه ۳۰٪');
    expect(out).toBe("\u066a\u06f3\u06f0 \ufb58\ufee8\ufe92\ufeea / \u066a\u06f7\u06f0 \ufb58\ufee0\ufbfd\u200c\ufe8d\ufeb3\ufe98\ufeae");
    expect(out).toContain('٪۷۰');
    expect(out).toContain('٪۳۰');
  });

  it('shapes ZWNJ words as one run', () => {
    expect(faVisual('می‌شود')).toBe("\ufee3\ufbfd\u200c\ufeb7\ufeee\ufea9");
  });

  it('handles mixed Persian/Latin lines (color line)', () => {
    expect(faVisual('رنگ انتخاب‌شده: کرم استخوانی — کد رنگ: #E8DFC8')).toBe("#E8DFC8 :\ufead\ufee7\ufb93 \ufb90\ufeaa \u2014 \ufe8d\ufeb3\ufe98\ufea8\ufeee\ufe8d\ufee7\ufbfd \ufb90\ufeae\ufee1 :\ufe8d\ufee7\ufe98\ufea8\ufe8e\ufe8f\u200c\ufeb7\ufeaa\ufee9 \ufead\ufee7\ufb93");
  });

  it('leaves pure Latin tokens untouched', () => {
    expect(faVisual('LM-UP-1001')).toBe('LM-UP-1001');
    expect(faVisual('کالا LM-UP-1001 موجود است')).toBe("\ufe8d\ufeb3\ufe96 \ufee3\ufeee\ufe9f\ufeee\ufea9 LM-UP-1001 \ufb90\ufe8e\ufefb");
  });
});
