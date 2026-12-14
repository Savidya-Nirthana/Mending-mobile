import { router } from 'expo-router';
import { useState } from 'react';

import { useSyncPill, type SyncPillState } from '@/features/submission';
import { toApiError, type ApiError } from '@/shared/api/apiError';
import { useToday } from '@/shared/hooks/useToday';
import { formatMoney } from '@/shared/utils/number';

import {
  ALLOWANCE_FILTER_LABELS,
  ALLOWANCE_FILTERS,
  allowanceTotals,
  matchesAllowanceFilter,
  toAllowanceListItem,
  type AllowanceFilter,
  type AllowanceListItem,
} from '../domain/allowanceRules';

import { useAllowancesQuery } from './useAllowancesQuery';
import type { EarningsState } from './useEarningsViewModel';

export type { AllowanceListItem };

export interface AllowanceFilterOption {
  value: AllowanceFilter;
  label: string;
}

export interface AllowancesViewModel {
  state: EarningsState;
  items: AllowanceListItem[];
  receivedTotalLabel: string;
  pendingTotalLabel: string;
  filterOptions: readonly AllowanceFilterOption[];
  selectedFilter: AllowanceFilter;
  selectFilter: (filter: AllowanceFilter) => void;
  emptyTitle: string;
  emptyBody: string;
  syncPill: SyncPillState;
  isRefreshing: boolean;
  loadError: ApiError | null;
  refresh: () => void;
  retry: () => void;
  goBack: () => void;
  openSyncCenter: () => void;
}

const FILTER_OPTIONS: readonly AllowanceFilterOption[] = ALLOWANCE_FILTERS.map((value) => ({
  value,
  label: ALLOWANCE_FILTER_LABELS[value],
}));

function emptyCopyFor(filter: AllowanceFilter): { title: string; body: string } {
  if (filter === 'GIVEN') {
    return {
      title: 'No daily expenses received yet',
      body: 'Daily expenses your admin has paid out will appear here.',
    };
  }
  if (filter === 'PENDING') {
    return {
      title: 'No pending daily expenses',
      body: 'Upcoming or unpaid daily expenses will appear here.',
    };
  }
  return {
    title: 'No daily expenses yet',
    body: 'Daily expenses your admin sets for your working days will appear here.',
  };
}

/**
 * Daily expenses (GET /employee/expenses): what an admin handed over for each working day, with
 * full payment details (method, paid time, reference and notes).
 */
export function useAllowancesViewModel(): AllowancesViewModel {
  const query = useAllowancesQuery();
  const syncPill = useSyncPill();
  const today = useToday();
  const [selectedFilter, setSelectedFilter] = useState<AllowanceFilter>('all');
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);

  const all = query.data ?? [];
  const totals = allowanceTotals(all);
  const visible = all.filter((item) => matchesAllowanceFilter(item, selectedFilter));
  const empty = emptyCopyFor(selectedFilter);

  let state: EarningsState = 'ready';
  if (!query.data) {
    if (query.isError) state = 'error';
    else if (query.fetchStatus === 'paused') state = 'waitingForNetwork';
    else state = 'loading';
  }

  return {
    state,
    items: visible.map((allowance) => toAllowanceListItem(allowance, today)),
    receivedTotalLabel: formatMoney(totals.received),
    pendingTotalLabel: formatMoney(totals.pending),
    filterOptions: FILTER_OPTIONS,
    selectedFilter,
    selectFilter: setSelectedFilter,
    emptyTitle: empty.title,
    emptyBody: empty.body,
    syncPill,
    isRefreshing: isPullRefreshing,
    loadError: state === 'error' ? toApiError(query.error) : null,
    refresh: () => {
      setIsPullRefreshing(true);
      void query.refetch().finally(() => {
        setIsPullRefreshing(false);
      });
    },
    retry: () => {
      void query.refetch();
    },
    goBack: () => {
      if (router.canGoBack()) router.back();
      else router.replace('/earnings');
    },
    openSyncCenter: () => {
      router.push('/sync');
    },
  };
}
