import { formatMoney } from '@/shared/utils/number';

/** "Good morning," before noon, "Good afternoon," until 5 pm, then "Good evening," (E 2.1). */
export function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning,';
  if (hour < 17) return 'Good afternoon,';
  return 'Good evening,';
}

export interface BalanceParts {
  approved: number;
  withdrawn: number;
  /** Pending visible allowances (e.g. sample allowances) counted in Available. */
  allowancePending?: number;
  /** Held by requests waiting for the admin. */
  pending: number;
}

/**
 * The line under the Available balance: shows pending allowances separately from approved
 * piece-rate earnings so workers always see where every rupee comes from.
 */
export function balanceBreakdown({ withdrawn, pending }: BalanceParts): string {
  const parts = [`Total Paid: ${formatMoney(withdrawn)}`];
  if (pending > 0) parts.push(`Held: ${formatMoney(pending)}`);
  return parts.join(' · ');
}

/** How many of today's tasks Home shows before "See all". */
export const TODAYS_TASKS_LIMIT = 3;
