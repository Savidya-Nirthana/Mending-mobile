import { fireEvent, render, screen } from '@testing-library/react-native';

import type { AllowancesViewModel } from '../../hooks/useAllowancesViewModel';
import type { EarningsHistoryViewModel } from '../../hooks/useEarningsHistoryViewModel';
import type { EarningsViewModel } from '../../hooks/useEarningsViewModel';
import AllowancesScreen from '../AllowancesScreen';
import EarningsHistoryScreen from '../EarningsHistoryScreen';
import EarningsScreen from '../EarningsScreen';

// FlashList ships ESM only; a FlatList renders the same rows under Jest.
jest.mock('@shopify/flash-list', () => ({
  FlashList: jest.requireActual<typeof import('react-native')>('react-native').FlatList,
}));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ period: 'thisMonth' }) }));
jest.mock('../../hooks/useEarningsViewModel', () => ({ useEarningsViewModel: jest.fn() }));
jest.mock('../../hooks/useEarningsHistoryViewModel', () => ({
  useEarningsHistoryViewModel: jest.fn(),
}));
jest.mock('../../hooks/useAllowancesViewModel', () => ({ useAllowancesViewModel: jest.fn() }));

const { useEarningsViewModel } = jest.requireMock<{ useEarningsViewModel: jest.Mock }>(
  '../../hooks/useEarningsViewModel',
);
const { useEarningsHistoryViewModel } = jest.requireMock<{
  useEarningsHistoryViewModel: jest.Mock;
}>('../../hooks/useEarningsHistoryViewModel');
const { useAllowancesViewModel } = jest.requireMock<{ useAllowancesViewModel: jest.Mock }>(
  '../../hooks/useAllowancesViewModel',
);

const syncPill = { status: 'synced', pendingCount: 0, failedCount: 0 } as const;

function makeOverview(overrides: Partial<EarningsViewModel> = {}): EarningsViewModel {
  return {
    state: 'ready',
    periodLabel: '1–9 Oct 2026',
    periodOptions: [{ value: 'lastMonth', label: 'Last month', detail: '1–30 Sep 2026' }],
    selectedPreset: 'thisMonth',
    isPeriodSheetOpen: false,
    summary: {
      estimated: 'Rs. 29,880',
      approved: 'Rs. 25,560',
      pendingAllowances: null,
      withdrawn: '− Rs. 10,000',
      available: 'Rs. 15,560',
    },
    hasHiddenAmounts: false,
    allowances: null,
    bars: [
      { key: '2026-10-01', label: '1', fraction: 1, accessibilityLabel: '1 Oct' },
      { key: '2026-10-02', label: '2', fraction: 0, accessibilityLabel: '2 Oct' },
    ],
    syncPill,
    isRefreshing: false,
    refreshFailed: false,
    loadError: null,
    openPeriodSheet: jest.fn(),
    closePeriodSheet: jest.fn(),
    selectPreset: jest.fn(),
    openHistory: jest.fn(),
    openAllowances: jest.fn(),
    openSyncCenter: jest.fn(),
    refresh: jest.fn(),
    retry: jest.fn(),
    ...overrides,
  };
}

function makeAllowances(overrides: Partial<AllowancesViewModel> = {}): AllowancesViewModel {
  return {
    state: 'ready',
    items: [
      {
        id: 'exp-1',
        expenseNumber: 'EXP-20261207-001',
        date: 'Today, 7 Dec',
        amount: 'LKR 1,500',
        status: { label: 'Given', tone: 'success' },
        paymentMethod: 'Cash',
        givenAtLabel: 'Today, 14:00',
        referenceNumber: 'REF-123',
        notes: 'Travel + lunch',
      },
    ],
    receivedTotalLabel: 'LKR 1,500',
    pendingTotalLabel: 'LKR 0',
    filterOptions: [
      { value: 'all', label: 'All' },
      { value: 'GIVEN', label: 'Given' },
      { value: 'PENDING', label: 'Pending' },
    ],
    selectedFilter: 'all',
    selectFilter: jest.fn(),
    emptyTitle: 'No daily expenses yet',
    emptyBody: 'Daily expenses your admin sets for your working days will appear here.',
    syncPill,
    isRefreshing: false,
    loadError: null,
    refresh: jest.fn(),
    retry: jest.fn(),
    goBack: jest.fn(),
    openSyncCenter: jest.fn(),
    ...overrides,
  };
}

function makeHistory(overrides: Partial<EarningsHistoryViewModel> = {}): EarningsHistoryViewModel {
  return {
    state: 'ready',
    periodLabel: '1–9 Oct 2026',
    filterOptions: [
      { value: 'all', label: 'All' },
      { value: 'approved', label: 'Approved' },
      { value: 'pending', label: 'Pending' },
    ],
    selectedFilter: 'all',
    selectFilter: jest.fn(),
    rows: [
      {
        id: 'pending-1',
        date: '9 Oct',
        orderNumber: 'ORD-0142',
        serviceName: 'Mending',
        items: '184',
        amount: '3,312',
        status: 'pending',
      },
    ],
    subtotal: { items: '184', amount: '3,312' },
    emptyMessage: 'No earnings in this period yet.',
    syncPill,
    isRefreshing: false,
    loadError: null,
    refresh: jest.fn(),
    retry: jest.fn(),
    goBack: jest.fn(),
    openSyncCenter: jest.fn(),
    ...overrides,
  };
}

describe('EarningsScreen', () => {
  it('shows the period, the summary and the chart (E 4.1)', async () => {
    const viewModel = makeOverview();
    useEarningsViewModel.mockReturnValue(viewModel);
    await render(<EarningsScreen />);

    expect(screen.getByText('1–9 Oct 2026')).toBeTruthy();
    expect(screen.getByText('Rs. 25,560')).toBeTruthy();
    expect(screen.getByText('− Rs. 10,000')).toBeTruthy();
    expect(screen.getByText('Only you can see your earnings.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('earnings-change-period'));
    expect(viewModel.openPeriodSheet).toHaveBeenCalled();
    await fireEvent.press(screen.getByText('View earnings history'));
    expect(viewModel.openHistory).toHaveBeenCalled();
  });

  it('shows the allowances card and the note about hidden rates when there are any', async () => {
    const viewModel = makeOverview({
      hasHiddenAmounts: true,
      allowances: { received: 'Rs. 3,000', pending: 'Rs. 2,000 pending (1)' },
    });
    useEarningsViewModel.mockReturnValue(viewModel);
    await render(<EarningsScreen />);

    expect(screen.getByTestId('earnings-hidden-rates')).toBeTruthy();
    expect(screen.getByText('Allowances')).toBeTruthy();
    expect(screen.getByText('Rs. 3,000')).toBeTruthy();
    expect(screen.getByText('Rs. 2,000 pending (1) · Tap to view payment details')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('earnings-allowances'));
    expect(viewModel.openAllowances).toHaveBeenCalled();
  });

  it('hides both when there is nothing to say', async () => {
    useEarningsViewModel.mockReturnValue(makeOverview());
    await render(<EarningsScreen />);

    expect(screen.queryByTestId('earnings-hidden-rates')).toBeNull();
    expect(screen.queryByTestId('earnings-allowances')).toBeNull();
  });

  it('lets the employee pick a period from the sheet', async () => {
    const viewModel = makeOverview({ isPeriodSheetOpen: true });
    useEarningsViewModel.mockReturnValue(viewModel);
    await render(<EarningsScreen />);

    await fireEvent.press(screen.getByText('Last month'));
    expect(viewModel.selectPreset).toHaveBeenCalledWith('lastMonth');
  });
});

describe('EarningsHistoryScreen', () => {
  it('shows the table with a subtotal (E 4.2)', async () => {
    useEarningsHistoryViewModel.mockReturnValue(makeHistory());
    await render(<EarningsHistoryScreen />);

    expect(screen.getByText('Order · Service')).toBeTruthy();
    expect(screen.getByText('ORD-0142')).toBeTruthy();
    expect(screen.getByTestId('earnings-subtotal')).toBeTruthy();
  });

  it('closes the card with a message when a filter is empty', async () => {
    useEarningsHistoryViewModel.mockReturnValue(makeHistory({ rows: [], subtotal: null }));
    await render(<EarningsHistoryScreen />);
    expect(screen.getByText('No earnings in this period yet.')).toBeTruthy();
  });
});

describe('AllowancesScreen', () => {
  it('lists each day’s daily expense with totals, filters, and payment details', async () => {
    const viewModel = makeAllowances();
    useAllowancesViewModel.mockReturnValue(viewModel);
    await render(<AllowancesScreen />);

    expect(screen.getByText('Daily expenses')).toBeTruthy();
    expect(screen.getByTestId('allowances-received-total')).toBeTruthy();
    expect(screen.getByText('Today, 7 Dec · EXP-20261207-001')).toBeTruthy();
    expect(screen.getByText('Cash')).toBeTruthy();
    expect(screen.getByText('Today, 14:00')).toBeTruthy();
    expect(screen.getByText('REF-123')).toBeTruthy();
    expect(screen.getByText('Travel + lunch')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('allowances-filter-GIVEN'));
    expect(viewModel.selectFilter).toHaveBeenCalledWith('GIVEN');
  });

  it('explains an empty list', async () => {
    useAllowancesViewModel.mockReturnValue(makeAllowances({ items: [] }));
    await render(<AllowancesScreen />);
    expect(screen.getByText('No daily expenses yet')).toBeTruthy();
  });
});
