import { describe, expect, it } from 'vitest';
import { accountLevelForCustomer, type CustomerRow } from './service';

function cust(partial: Partial<CustomerRow>): CustomerRow {
  return partial as CustomerRow;
}

describe('accountLevelForCustomer', () => {
  it('null and plain retail are level 1', () => {
    expect(accountLevelForCustomer(null).level).toBe(1);
    expect(accountLevelForCustomer(cust({ type: 'retail', wholesaleStatus: 'none' })).level).toBe(1);
  });

  it('professional without a business profile stays level 1', () => {
    expect(accountLevelForCustomer(cust({ type: 'professional', businessName: null })).level).toBe(1);
  });

  it('professional with a business profile is level 2', () => {
    const lvl = accountLevelForCustomer(cust({ type: 'professional', businessName: 'مزون الف' }));
    expect(lvl.level).toBe(2);
    expect(lvl.labelFa).toBe('همکار');
  });

  it('unapproved B2B types stay level 1', () => {
    expect(accountLevelForCustomer(cust({ type: 'wholesale', wholesaleStatus: 'pending' })).level).toBe(1);
    expect(accountLevelForCustomer(cust({ type: 'manufacturer', wholesaleStatus: 'needs_info' })).level).toBe(1);
    expect(accountLevelForCustomer(cust({ type: 'representative', wholesaleStatus: 'pending' })).level).toBe(1);
  });

  it('approved wholesale/manufacturer/organization are level 2', () => {
    for (const type of ['wholesale', 'manufacturer', 'organization'] as const) {
      expect(accountLevelForCustomer(cust({ type, wholesaleStatus: 'approved' })).level).toBe(2);
    }
  });

  it('approved representative is level 3', () => {
    const lvl = accountLevelForCustomer(cust({ type: 'representative', wholesaleStatus: 'approved' }));
    expect(lvl.level).toBe(3);
    expect(lvl.labelFa).toBe('نماینده فروش');
  });
});
