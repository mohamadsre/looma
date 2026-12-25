import { describe, expect, it } from 'vitest';
import { formatNumber, formatQuantity, formatToman } from './format';

describe('formatNumber', () => {
  it('formats with Persian digits and thousands separators', () => {
    expect(formatNumber(1234567)).toBe('۱٬۲۳۴٬۵۶۷');
    expect(formatNumber(42)).toBe('۴۲');
    expect(formatNumber(0)).toBe('۰');
  });
});

describe('formatToman', () => {
  it('appends the تومان unit to integer amounts', () => {
    expect(formatToman(1250000)).toBe('۱٬۲۵۰٬۰۰۰ تومان');
  });
});

describe('formatQuantity', () => {
  it('combines a Persian number with a unit label', () => {
    expect(formatQuantity(12, 'متر')).toBe('۱۲ متر');
  });
});
