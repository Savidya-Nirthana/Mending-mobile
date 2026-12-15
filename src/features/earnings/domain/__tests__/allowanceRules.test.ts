import {
  allowanceDetail,
  allowanceTotals,
  formatAllowanceAmount,
  formatPaymentMethod,
  hasAllowances,
  matchesAllowanceFilter,
  toAllowanceListItem,
} from '../allowanceRules';

import type { Allowance } from '../../types';

function makeAllowance(overrides: Partial<Allowance> = {}): Allowance {
  return {
    id: 'exp-1',
    number: 'EXP-20261207-001',
    date: '2026-12-07',
    amount: 1500,
    currency: 'LKR',
    status: 'GIVEN',
    method: 'CASH',
    givenAt: '2026-12-07T08:30:00.000Z',
    referenceNumber: 'REF-123',
    notes: 'Travel + lunch',
    ...overrides,
  };
}

describe('allowanceRules', () => {
  it('formats the amount in its currency', () => {
    expect(formatAllowanceAmount(makeAllowance({ amount: 1500.5 }))).toBe('Rs. 1,500.50');
  });

  it('describes how a given allowance was handed over', () => {
    expect(allowanceDetail(makeAllowance())).toBe('Cash · REF-123 · Travel + lunch');
  });

  it('names no method for one still pending (the default CASH means nothing yet)', () => {
    expect(
      allowanceDetail(makeAllowance({ status: 'PENDING', referenceNumber: null, notes: null })),
    ).toBeNull();
  });

  it('formats payment methods cleanly', () => {
    expect(formatPaymentMethod('BANK_TRANSFER')).toBe('Bank transfer');
    expect(formatPaymentMethod('CASH')).toBe('Cash');
    expect(formatPaymentMethod(null)).toBeNull();
  });

  it('totals received and pending daily expenses separately', () => {
    const totals = allowanceTotals([
      makeAllowance({ id: '1', status: 'GIVEN', amount: 1000 }),
      makeAllowance({ id: '2', status: 'GIVEN', amount: 500 }),
      makeAllowance({ id: '3', status: 'PENDING', amount: 750 }),
      makeAllowance({ id: '4', status: 'CANCELLED', amount: 200 }),
    ]);
    expect(totals).toEqual({ received: 1500, pending: 750, pendingCount: 1 });
  });

  it('filters by all, GIVEN, or PENDING', () => {
    const given = makeAllowance({ status: 'GIVEN' });
    const pending = makeAllowance({ status: 'PENDING' });
    expect(matchesAllowanceFilter(given, 'all')).toBe(true);
    expect(matchesAllowanceFilter(given, 'GIVEN')).toBe(true);
    expect(matchesAllowanceFilter(given, 'PENDING')).toBe(false);
    expect(matchesAllowanceFilter(pending, 'PENDING')).toBe(true);
  });

  it('maps a given expense into structured payment details and hides method while pending', () => {
    const givenItem = toAllowanceListItem(makeAllowance(), '2026-12-07');
    expect(givenItem.expenseNumber).toBe('EXP-20261207-001');
    expect(givenItem.amount).toBe('Rs. 1,500');
    expect(givenItem.paymentMethod).toBe('Cash');
    expect(givenItem.givenAtLabel).toBeTruthy();
    expect(givenItem.referenceNumber).toBe('REF-123');
    expect(givenItem.notes).toBe('Travel + lunch');

    const pendingItem = toAllowanceListItem(
      makeAllowance({ status: 'PENDING', givenAt: null, referenceNumber: null, notes: null }),
      '2026-12-07',
    );
    expect(pendingItem.paymentMethod).toBeNull();
    expect(pendingItem.givenAtLabel).toBeNull();
  });

  it('shows the overview card only when there is something to show', () => {
    expect(hasAllowances(null)).toBe(false);
    expect(hasAllowances({ totalGiven: 0, totalPending: 0, pendingCount: 0 })).toBe(false);
    expect(hasAllowances({ totalGiven: 0, totalPending: 2000, pendingCount: 1 })).toBe(true);
  });
});
