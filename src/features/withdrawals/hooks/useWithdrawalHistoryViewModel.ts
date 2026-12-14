import { router } from 'expo-router';
import { useState } from 'react';

import {
  ALLOWANCE_FILTER_LABELS,
  ALLOWANCE_FILTERS,
  allowanceTotals,
  matchesAllowanceFilter,
  toAllowanceListItem,
  useAllowancesQuery,
  type AllowanceFilter,
  type AllowanceListItem,
} from '@/features/earnings';
import { useSyncPill, type SyncPillState } from '@/features/submission';
import { toApiError, type ApiError } from '@/shared/api/apiError';
import { features } from '@/shared/config/features';
import { useIsOnline } from '@/shared/hooks/useIsOnline';
import { useToday } from '@/shared/hooks/useToday';
import { formatDayMonth } from '@/shared/utils/date';
import { formatAmount, formatMoney } from '@/shared/utils/number';

import {
  formatShortReference,
  matchesWithdrawalFilter,
  paidTotal,
  pendingTotal,
  WITHDRAWAL_FILTER_LABELS,
  WITHDRAWAL_FILTERS,
  WITHDRAWAL_STATUS_LABELS,
  type WithdrawalFilter,
} from '../domain/withdrawalRules';
import type { WithdrawalStatus } from '../types';

import { useWithdrawalHistory } from './useWithdrawalHistory';

export type PayoutCategory = 'salary' | 'expenses';

export interface PayoutCategoryOption {
  value: PayoutCategory;
  label: string;
}

export interface ExpenseFilterOption {
  value: AllowanceFilter;
  label: string;
}

/** One table row (E 5.5), formatted. */
export interface WithdrawalRow {
  id: string;
  /** "9 Oct". */
  dateLabel: string;
  /** "WD-0031". */
  reference: string;
  /** "BOC ···· 4421", or how an admin paid ("Bank transfer"). */
  accountLabel: string;
  /** "10,000". */
  amountLabel: string;
  status: WithdrawalStatus;
  statusLabel: string;
  /** The last row closes the table card. */
  isLast: boolean;
}

export interface WithdrawalFilterOption {
  value: WithdrawalFilter;
  label: string;
}

/** loading and waitingForNetwork only happen before anything is cached. */
export type WithdrawalHistoryState = 'loading' | 'waitingForNetwork' | 'error' | 'ready';

export interface WithdrawalHistoryViewModel {
  state: WithdrawalHistoryState;
  subtitle: string;
  payoutCategory: PayoutCategory;
  selectPayoutCategory: (category: PayoutCategory) => void;
  categoryOptions: readonly PayoutCategoryOption[];
  rows: WithdrawalRow[];
  /** "LKR 10,000". */
  withdrawnLabel: string;
  pendingLabel: string;
  filterOptions: readonly WithdrawalFilterOption[];
  selectedFilter: WithdrawalFilter;
  selectFilter: (filter: WithdrawalFilter) => void;
  /** The table's only row when the filter matches nothing. */
  emptyMessage: string;
  /** Daily expenses totals and cards when viewing the Daily expenses category. */
  expensesReceivedLabel: string;
  expensesPendingLabel: string;
  expenseFilterOptions: readonly ExpenseFilterOption[];
  selectedExpenseFilter: AllowanceFilter;
  selectExpenseFilter: (filter: AllowanceFilter) => void;
  expenseItems: AllowanceListItem[];
  expenseEmptyMessage: string;
  /** Undefined on the tab's root screen, which has no back button. */
  goBack: (() => void) | undefined;
  isOnline: boolean;
  syncPill: SyncPillState;
  openSyncCenter: () => void;
  isRefreshing: boolean;
  refresh: () => void;
  /** The last refresh failed, so saved payouts are shown. */
  refreshFailed: boolean;
  /** Blocking error: nothing cached to show. */
  loadError: ApiError | null;
  retry: () => void;
}

const FILTER_OPTIONS: readonly WithdrawalFilterOption[] = WITHDRAWAL_FILTERS.map((value) => ({
  value,
  label: WITHDRAWAL_FILTER_LABELS[value],
}));

const EXPENSE_FILTER_OPTIONS: readonly ExpenseFilterOption[] = ALLOWANCE_FILTERS.map((value) => ({
  value,
  label: ALLOWANCE_FILTER_LABELS[value],
}));

function emptyMessageFor(filter: WithdrawalFilter): string {
  if (filter === 'all') return 'No withdrawals yet.';
  return `No ${WITHDRAWAL_FILTER_LABELS[filter].toLowerCase()} withdrawals.`;
}

function expenseEmptyMessageFor(filter: AllowanceFilter): string {
  if (filter === 'all') return 'No daily expenses yet.';
  if (filter === 'GIVEN') return 'No daily expenses received yet.';
  return 'No pending daily expenses.';
}

/**
 * Withdrawal history (E 5.5): totals, status filters and the payouts table, plus a toggle to view
 * daily expense payouts and their payment details.
 */
export function useWithdrawalHistoryViewModel({
  isTabRoot,
}: {
  isTabRoot: boolean;
}): WithdrawalHistoryViewModel {
  const history = useWithdrawalHistory();
  const allowancesQuery = useAllowancesQuery();
  const isOnline = useIsOnline();
  const syncPill = useSyncPill();
  const today = useToday();
  const [payoutCategory, setPayoutCategory] = useState<PayoutCategory>('salary');
  const [selectedFilter, setSelectedFilter] = useState<WithdrawalFilter>('all');
  const [selectedExpenseFilter, setSelectedExpenseFilter] = useState<AllowanceFilter>('all');
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);

  const { withdrawals } = history;
  const visible = withdrawals.filter((item) => matchesWithdrawalFilter(item, selectedFilter));
  const rows = visible.map((item, index) => ({
    id: item.id,
    dateLabel: formatDayMonth(item.date),
    reference: formatShortReference(item.reference),
    accountLabel: item.accountLabel,
    amountLabel: formatAmount(item.amount),
    status: item.status,
    statusLabel: WITHDRAWAL_STATUS_LABELS[item.status],
    isLast: index === visible.length - 1,
  }));

  const allowances = allowancesQuery.data ?? [];
  const expenseTotals = allowanceTotals(allowances);
  const visibleExpenses = allowances.filter((item) =>
    matchesAllowanceFilter(item, selectedExpenseFilter),
  );
  const expenseItems = visibleExpenses.map((item) => toAllowanceListItem(item, today));

  const categoryOptions: readonly PayoutCategoryOption[] = [
    { value: 'salary', label: 'Salary payouts' },
    {
      value: 'expenses',
      label:
        expenseTotals.received > 0
          ? `Daily expenses (${formatMoney(expenseTotals.received)})`
          : 'Daily expenses',
    },
  ];

  const isExpenses = payoutCategory === 'expenses';
  let state: WithdrawalHistoryState = 'ready';
  if (isExpenses) {
    if (allowancesQuery.data === undefined) {
      if (allowancesQuery.isError) state = 'error';
      else if (allowancesQuery.fetchStatus === 'paused') state = 'waitingForNetwork';
      else state = 'loading';
    }
  } else if (!history.hasData) {
    if (history.isError) state = 'error';
    else if (history.isPaused) state = 'waitingForNetwork';
    else state = 'loading';
  }

  return {
    state,
    subtitle: features.withdrawalRequests ? 'Your payout requests' : 'Payouts from your admin',
    payoutCategory,
    selectPayoutCategory: setPayoutCategory,
    categoryOptions,
    rows,
    withdrawnLabel: formatMoney(paidTotal(withdrawals)),
    pendingLabel: formatMoney(pendingTotal(withdrawals)),
    filterOptions: FILTER_OPTIONS,
    selectedFilter,
    selectFilter: setSelectedFilter,
    emptyMessage: emptyMessageFor(selectedFilter),
    expensesReceivedLabel: formatMoney(expenseTotals.received),
    expensesPendingLabel: formatMoney(expenseTotals.pending),
    expenseFilterOptions: EXPENSE_FILTER_OPTIONS,
    selectedExpenseFilter,
    selectExpenseFilter: setSelectedExpenseFilter,
    expenseItems,
    expenseEmptyMessage: expenseEmptyMessageFor(selectedExpenseFilter),
    goBack: isTabRoot
      ? undefined
      : () => {
          if (router.canGoBack()) router.back();
          else router.replace('/withdraw');
        },
    isOnline,
    syncPill,
    openSyncCenter: () => {
      router.push('/sync');
    },
    isRefreshing: isPullRefreshing,
    refresh: () => {
      setIsPullRefreshing(true);
      void Promise.allSettled([history.refetch(), allowancesQuery.refetch()]).finally(() => {
        setIsPullRefreshing(false);
      });
    },
    refreshFailed: isExpenses ? allowancesQuery.isRefetchError : history.isRefetchError,
    loadError:
      state === 'error' ? toApiError(isExpenses ? allowancesQuery.error : history.error) : null,
    retry: () => {
      if (isExpenses) void allowancesQuery.refetch();
      else void history.refetch();
    },
  };
}
