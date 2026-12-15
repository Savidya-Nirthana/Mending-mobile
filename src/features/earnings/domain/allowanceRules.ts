import type { StatusTone } from '@/shared/theme';
import { formatDateTime, formatRelativeDayMonth, type CalendarDate } from '@/shared/utils/date';
import { displayCurrency, formatAmount, roundToCents } from '@/shared/utils/number';

import type { Allowance, AllowanceStatus, AllowanceSummary, PaymentMethod } from '../types';

export const ALLOWANCE_STATUS_LABELS: Record<AllowanceStatus, string> = {
  PENDING: 'Pending',
  GIVEN: 'Given',
  CANCELLED: 'Cancelled',
};

export const ALLOWANCE_STATUS_TONES: Record<AllowanceStatus, StatusTone> = {
  PENDING: 'warning',
  GIVEN: 'success',
  CANCELLED: 'neutral',
};

export type AllowanceFilter = 'all' | 'GIVEN' | 'PENDING';

export const ALLOWANCE_FILTERS: readonly AllowanceFilter[] = ['all', 'GIVEN', 'PENDING'];

export const ALLOWANCE_FILTER_LABELS: Record<AllowanceFilter, string> = {
  all: 'All',
  GIVEN: 'Given',
  PENDING: 'Pending',
};

export function matchesAllowanceFilter(allowance: Allowance, filter: AllowanceFilter): boolean {
  return filter === 'all' || allowance.status === filter;
}

const METHOD_LABELS: Record<PaymentMethod, string> = {
  BANK_TRANSFER: 'Bank transfer',
  CASH: 'Cash',
  CHEQUE: 'Cheque',
  ONLINE_CARD: 'Card',
  OTHER: 'Other',
};

/** Human-readable payment method, or null when unknown. */
export function formatPaymentMethod(method: PaymentMethod | null): string | null {
  return method ? METHOD_LABELS[method] : null;
}

/** "Rs. 1,500". */
export function formatAllowanceAmount(allowance: Pick<Allowance, 'amount' | 'currency'>): string {
  return `${displayCurrency(allowance.currency)} ${formatAmount(allowance.amount)}`;
}

/** "Cash · REF-123 · Travel and lunch": what is known about how it was handed over. */
export function allowanceDetail(allowance: Allowance): string | null {
  const parts = [
    allowance.status === 'GIVEN' && allowance.method ? METHOD_LABELS[allowance.method] : null,
    allowance.referenceNumber,
    allowance.notes,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(' · ') : null;
}

export interface AllowanceTotals {
  received: number;
  pending: number;
  pendingCount: number;
}

/** Total received (GIVEN) and still pending across all daily expenses. */
export function allowanceTotals(allowances: readonly Allowance[]): AllowanceTotals {
  let received = 0;
  let pending = 0;
  let pendingCount = 0;
  for (const item of allowances) {
    if (item.status === 'GIVEN') {
      received += item.amount;
    } else if (item.status === 'PENDING') {
      pending += item.amount;
      pendingCount += 1;
    }
  }
  return {
    received: roundToCents(received),
    pending: roundToCents(pending),
    pendingCount,
  };
}

export interface AllowanceListItem {
  id: string;
  expenseNumber: string;
  date: string;
  amount: string;
  status: { label: string; tone: StatusTone };
  /** Method when given (the default CASH on PENDING rows is not a payment yet). */
  paymentMethod: string | null;
  /** Formatted givenAt timestamp when handed over. */
  givenAtLabel: string | null;
  referenceNumber: string | null;
  notes: string | null;
}

/** Format one daily expense for display with its full payment information. */
export function toAllowanceListItem(allowance: Allowance, today: CalendarDate): AllowanceListItem {
  const isGiven = allowance.status === 'GIVEN';
  const givenAtFormatted =
    isGiven && allowance.givenAt ? formatDateTime(allowance.givenAt, today) : '';
  return {
    id: allowance.id,
    expenseNumber: allowance.number,
    date: formatRelativeDayMonth(allowance.date, today),
    amount: formatAllowanceAmount(allowance),
    status: {
      label: ALLOWANCE_STATUS_LABELS[allowance.status],
      tone: ALLOWANCE_STATUS_TONES[allowance.status],
    },
    paymentMethod: isGiven ? formatPaymentMethod(allowance.method) : null,
    givenAtLabel: givenAtFormatted || null,
    referenceNumber: allowance.referenceNumber,
    notes: allowance.notes,
  };
}

/** Shown on the Earnings overview only once there is something to show. */
export function hasAllowances(summary: AllowanceSummary | null): summary is AllowanceSummary {
  return (
    summary !== null &&
    (summary.totalGiven > 0 || summary.totalPending > 0 || summary.pendingCount > 0)
  );
}
