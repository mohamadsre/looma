import { describe, expect, it } from 'vitest';
import { isVerifiedFreshOffer, SUPPLIER_VERIFIED_DAYS } from './service';
import { tehranMonthStart } from '@/modules/orders/service';

const NOW = new Date('2026-06-15T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

describe('isVerifiedFreshOffer', () => {
  it('verified within the window with qty > 0 counts', () => {
    expect(
      isVerifiedFreshOffer(
        { verificationStatus: 'verified', lastVerifiedAt: new Date(NOW.getTime() - 2 * DAY), reportedAvailableQty: 100 },
        NOW,
      ),
    ).toBe(true);
  });

  it('exactly at the window boundary still counts', () => {
    expect(
      isVerifiedFreshOffer(
        {
          verificationStatus: 'verified',
          lastVerifiedAt: new Date(NOW.getTime() - SUPPLIER_VERIFIED_DAYS * DAY),
          reportedAvailableQty: 1,
        },
        NOW,
      ),
    ).toBe(true);
  });

  it('older than the window does not count', () => {
    expect(
      isVerifiedFreshOffer(
        {
          verificationStatus: 'verified',
          lastVerifiedAt: new Date(NOW.getTime() - (SUPPLIER_VERIFIED_DAYS + 1) * DAY),
          reportedAvailableQty: 100,
        },
        NOW,
      ),
    ).toBe(false);
  });

  it('pending/rejected/missing dates never count', () => {
    const base = { lastVerifiedAt: NOW, reportedAvailableQty: 10 };
    expect(isVerifiedFreshOffer({ ...base, verificationStatus: 'pending' }, NOW)).toBe(false);
    expect(isVerifiedFreshOffer({ ...base, verificationStatus: 'rejected' }, NOW)).toBe(false);
    expect(isVerifiedFreshOffer({ verificationStatus: 'verified', lastVerifiedAt: null, reportedAvailableQty: 10 }, NOW)).toBe(false);
  });

  it('zero or missing quantity never counts', () => {
    expect(
      isVerifiedFreshOffer({ verificationStatus: 'verified', lastVerifiedAt: NOW, reportedAvailableQty: 0 }, NOW),
    ).toBe(false);
    expect(
      isVerifiedFreshOffer({ verificationStatus: 'verified', lastVerifiedAt: NOW, reportedAvailableQty: null }, NOW),
    ).toBe(false);
  });

  it('future verification dates do not count', () => {
    expect(
      isVerifiedFreshOffer(
        { verificationStatus: 'verified', lastVerifiedAt: new Date(NOW.getTime() + DAY), reportedAvailableQty: 5 },
        NOW,
      ),
    ).toBe(false);
  });
});

describe('tehranMonthStart', () => {
  it('returns the first day of the Tehran month in UTC', () => {
    // 2026-03-15T10:00Z = 13:30 Tehran same day -> Mar 1 00:00 Tehran = Feb 28 20:30Z
    expect(tehranMonthStart(new Date('2026-03-15T10:00:00Z')).toISOString()).toBe('2026-02-28T20:30:00.000Z');
  });

  it('handles the year boundary in Tehran time', () => {
    // 2025-12-31T21:00Z = 2026-01-01 00:30 Tehran -> Jan 1 00:00 Tehran = Dec 31 20:30Z
    expect(tehranMonthStart(new Date('2025-12-31T21:00:00Z')).toISOString()).toBe('2025-12-31T20:30:00.000Z');
  });
});
