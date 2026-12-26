import { describe, expect, it } from 'vitest';
import {
  buildSalesSeries,
  parseDashboardRange,
  rangeStart,
  summarizeItems,
  tehranDayStart,
} from './analytics';

describe('tehranDayStart', () => {
  it('midday Tehran belongs to the same Tehran day', () => {
    // 10:00Z = 13:30 Tehran on Mar 15 → Mar 15 00:00 Tehran = Mar 14 20:30Z
    expect(tehranDayStart(new Date('2026-03-15T10:00:00Z')).toISOString()).toBe('2026-03-14T20:30:00.000Z');
  });

  it('just after Tehran midnight belongs to the new day', () => {
    // 21:00Z Mar 14 = 00:30 Tehran Mar 15
    expect(tehranDayStart(new Date('2026-03-14T21:00:00Z')).toISOString()).toBe('2026-03-14T20:30:00.000Z');
  });

  it('just before Tehran midnight belongs to the previous day', () => {
    // 20:29Z Mar 14 = 23:59 Tehran Mar 14 → Mar 14 00:00 Tehran = Mar 13 20:30Z
    expect(tehranDayStart(new Date('2026-03-14T20:29:00Z')).toISOString()).toBe('2026-03-13T20:30:00.000Z');
  });
});

describe('rangeStart', () => {
  const now = new Date('2026-06-15T12:00:00Z');

  it('today starts at Tehran midnight', () => {
    expect(rangeStart('today', now)?.toISOString()).toBe(tehranDayStart(now).toISOString());
  });

  it('rolling windows subtract whole days', () => {
    expect(rangeStart('7d', now)?.toISOString()).toBe('2026-06-08T12:00:00.000Z');
    expect(rangeStart('30d', now)?.toISOString()).toBe('2026-05-16T12:00:00.000Z');
    expect(rangeStart('90d', now)?.toISOString()).toBe('2026-03-17T12:00:00.000Z');
  });

  it('all has no start bound', () => {
    expect(rangeStart('all', now)).toBeNull();
  });
});

describe('parseDashboardRange', () => {
  it('accepts known ranges and defaults to 30d', () => {
    expect(parseDashboardRange('today')).toBe('today');
    expect(parseDashboardRange('90d')).toBe('90d');
    expect(parseDashboardRange('garbage')).toBe('30d');
    expect(parseDashboardRange(undefined)).toBe('30d');
    expect(parseDashboardRange(null)).toBe('30d');
  });
});

describe('summarizeItems', () => {
  it('computes revenue and profit only where cost is known', () => {
    const summary = summarizeItems([
      { lineTotalToman: 1000, purchaseCostToman: 600, qty: 2 }, // profit 1000-1200 = -200? no: lineTotal is qty*unit → profit = 1000-1200 = -200
      { lineTotalToman: 500, purchaseCostToman: 100, qty: 5 }, // profit 0
      { lineTotalToman: 700, purchaseCostToman: null, qty: 1 }, // excluded from profit
    ]);
    expect(summary.revenueToman).toBe(2200);
    expect(summary.profitToman).toBe(-200);
    expect(summary.itemsKnownCost).toBe(2);
    expect(summary.itemsTotal).toBe(3);
  });

  it('handles empty input', () => {
    expect(summarizeItems([])).toEqual({ revenueToman: 0, profitToman: 0, itemsKnownCost: 0, itemsTotal: 0 });
  });
});

describe('buildSalesSeries', () => {
  const now = new Date('2026-06-15T12:00:00Z'); // 15:30 Tehran

  it('today buckets by Tehran hour', () => {
    const series = buildSalesSeries(
      [
        { createdAt: new Date('2026-06-15T10:00:00Z'), totalToman: 100 }, // 13:30 Tehran
        { createdAt: new Date('2026-06-15T01:00:00Z'), totalToman: 50 }, // 04:30 Tehran
      ],
      'today',
      now,
    );
    expect(series).toHaveLength(24);
    expect(series[13].revenueToman).toBe(100);
    expect(series[13].orders).toBe(1);
    expect(series[4].revenueToman).toBe(50);
    expect(series[0].revenueToman).toBe(0);
  });

  it('7d buckets by Tehran day with zero-filled gaps', () => {
    const series = buildSalesSeries(
      [
        { createdAt: new Date('2026-06-15T10:00:00Z'), totalToman: 300 }, // today (Jun 15 Tehran)
        { createdAt: new Date('2026-06-09T10:00:00Z'), totalToman: 200 }, // Jun 9 Tehran (7-day window start day)
      ],
      '7d',
      now,
    );
    expect(series).toHaveLength(7);
    expect(series[6].revenueToman).toBe(300);
    expect(series[0].revenueToman).toBe(200);
    expect(series[3].revenueToman).toBe(0);
    expect(series[3].orders).toBe(0);
  });

  it('90d buckets weekly aligned to Tehran day starts', () => {
    const series = buildSalesSeries(
      [{ createdAt: new Date('2026-06-15T10:00:00Z'), totalToman: 900 }],
      '90d',
      now,
    );
    expect(series.length).toBe(13);
    expect(series[12].revenueToman).toBe(900);
    expect(series[0].revenueToman).toBe(0);
  });

  it('all starts at the earliest order week', () => {
    const series = buildSalesSeries(
      [{ createdAt: new Date('2026-06-08T10:00:00Z'), totalToman: 42 }], // Jun 8 Tehran
      'all',
      now,
    );
    expect(series.length).toBe(2); // Jun 8 week + Jun 15 week
    expect(series[0].revenueToman).toBe(42);
    expect(series[1].revenueToman).toBe(0);
  });
});
