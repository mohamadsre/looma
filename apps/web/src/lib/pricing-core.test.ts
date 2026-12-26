import { describe, expect, it } from 'vitest';
import { effectiveOrderStep, pickTier, qtySatisfiesStep, startingPriceToman } from './pricing-core';

describe('pickTier', () => {
  const tiers = [
    { minQty: 1, priceToman: 350000 },
    { minQty: 10, priceToman: 300000 },
    { minQty: 30, priceToman: 270000 },
    { minQty: 100, priceToman: 240000 },
  ];

  it('picks the greatest satisfied minimum', () => {
    expect(pickTier(tiers, 1)?.priceToman).toBe(350000);
    expect(pickTier(tiers, 9)?.priceToman).toBe(350000);
    expect(pickTier(tiers, 10)?.priceToman).toBe(300000);
    expect(pickTier(tiers, 99)?.priceToman).toBe(270000);
    expect(pickTier(tiers, 500)?.priceToman).toBe(240000);
  });

  it('returns null below every minimum', () => {
    expect(pickTier([{ minQty: 6, priceToman: 100 }], 5)).toBeNull();
  });

  it('starting price is the minimum across tiers', () => {
    expect(startingPriceToman(tiers)).toBe(240000);
    expect(startingPriceToman([])).toBeNull();
  });
});

describe('order step helpers', () => {
  it('defaults to step 1 for missing/invalid steps', () => {
    expect(effectiveOrderStep(undefined, 'meter')).toBe(1);
    expect(effectiveOrderStep(1, 'meter')).toBe(1);
    expect(effectiveOrderStep(0, 'meter')).toBe(1);
    expect(effectiveOrderStep(-3, 'piece')).toBe(1);
  });

  it('keeps valid steps above 1', () => {
    expect(effectiveOrderStep(5, 'meter')).toBe(5);
    expect(effectiveOrderStep(12, 'piece')).toBe(12);
  });

  it('sample orders are always step 1', () => {
    expect(effectiveOrderStep(5, 'sample')).toBe(1);
    expect(qtySatisfiesStep(1, effectiveOrderStep(5, 'sample'))).toBe(true);
  });

  it('validates multiples', () => {
    expect(qtySatisfiesStep(10, 5)).toBe(true);
    expect(qtySatisfiesStep(7, 5)).toBe(false);
    expect(qtySatisfiesStep(5, 5)).toBe(true);
    expect(qtySatisfiesStep(0, 5)).toBe(false);
    expect(qtySatisfiesStep(3, 1)).toBe(true);
    expect(qtySatisfiesStep(2.5, 1)).toBe(false);
  });
});
