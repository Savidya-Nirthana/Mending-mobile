import { fireEvent, render, screen } from '@testing-library/react-native';

import { makeTask } from '@/features/tasks/__fixtures__/taskFixtures';

import type { HomeViewModel } from '../../hooks/useHomeViewModel';
import HomeScreen from '../HomeScreen';

jest.mock('@/features/tasks', () => ({
  TaskCard: jest.requireActual<{ TaskCard: unknown }>('@/features/tasks/components/TaskCard')
    .TaskCard,
}));
jest.mock('../../hooks/useHomeViewModel', () => ({ useHomeViewModel: jest.fn() }));

const { useHomeViewModel } = jest.requireMock<{ useHomeViewModel: jest.Mock }>(
  '../../hooks/useHomeViewModel',
);

function makeViewModel(overrides: Partial<HomeViewModel> = {}): HomeViewModel {
  return {
    greeting: 'Good morning,',
    name: 'Kasun Fernando',
    imageUrl: null,
    syncPill: { status: 'synced', pendingCount: 0, failedCount: 0 },
    isOnline: true,
    balance: 'Rs. 15,560',
    breakdown: 'Total Paid: Rs. 10,000',
    salaryStream: { pending: 'Rs. 13,560', paid: 'Rs. 10,000' },
    allowanceStream: { pending: 'Rs. 2,000', paid: 'Rs. 0' },
    withdrawLabel: 'Request withdrawal',
    withdrawIcon: 'arrow-up-right',
    stats: { items: '1,420', accepted: '1,296', estimatedEarnings: '29,880' },
    earningsUnavailable: false,
    tasks: [
      {
        task: makeTask({ id: 't1', status: 'ACCEPTED' }),
        badge: { label: 'In progress', tone: 'info' },
        due: { label: 'Due today', isOverdue: false },
        uploadBadge: null,
      },
      {
        task: makeTask({ id: 't2', orderNumber: 'ORD-2026-0138' }),
        badge: { label: 'Overdue', tone: 'danger' },
        due: { label: 'Overdue 6 days', isOverdue: true },
        uploadBadge: null,
      },
    ],
    tasksHeading: "Today's tasks",
    tasksEmpty: {
      title: 'Nothing due today',
      body: 'Tasks due today and anything overdue will show here.',
    },
    selectedDay: '0',
    dateSelectorLabel: 'Today · Wed 16 Dec',
    dateOptions: [
      { value: '0', label: 'Today', detail: 'Wed 16 Dec · 2 tasks' },
      { value: '1', label: 'Tomorrow', detail: 'Thu 17 Dec · No tasks' },
      { value: '2', label: 'Fri 18 Dec', detail: 'No tasks' },
      { value: '3', label: 'Sat 19 Dec', detail: '1 task' },
    ],
    isDateSheetOpen: false,
    hasMoreTasks: false,
    tasksState: 'ready',
    isRefreshing: false,
    openDateSheet: jest.fn(),
    closeDateSheet: jest.fn(),
    selectDay: jest.fn(),
    refresh: jest.fn(),
    retryTasks: jest.fn(),
    openTask: jest.fn(),
    seeAllTasks: jest.fn(),
    openWithdraw: jest.fn(),
    openSalary: jest.fn(),
    openAllowances: jest.fn(),
    openSyncCenter: jest.fn(),
    ...overrides,
  };
}

describe('HomeScreen', () => {
  it('shows the greeting, balance, numbers and today’s tasks (E 2.1)', async () => {
    const viewModel = makeViewModel();
    useHomeViewModel.mockReturnValue(viewModel);
    await render(<HomeScreen />);

    expect(screen.getByText('Kasun Fernando')).toBeTruthy();
    expect(screen.getByText('Rs. 15,560')).toBeTruthy();
    expect(screen.getByTestId('home-salary-card')).toBeTruthy();
    expect(screen.getByTestId('home-allowance-card')).toBeTruthy();
    expect(screen.getByText('Total Paid: Rs. 10,000')).toBeTruthy();
    expect(screen.getByText('1,296')).toBeTruthy();
    expect(screen.getByText('Overdue 6 days')).toBeTruthy();
    expect(screen.getByText('All synced')).toBeTruthy();

    await fireEvent.press(screen.getByText('Request withdrawal'));
    expect(viewModel.openWithdraw).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('home-task-t2'));
    expect(viewModel.openTask).toHaveBeenCalledWith('t2');
    await fireEvent.press(screen.getByText('See all'));
    expect(viewModel.seeAllTasks).toHaveBeenCalled();
  });

  it('says so when nothing is due today', async () => {
    useHomeViewModel.mockReturnValue(makeViewModel({ tasks: [] }));
    await render(<HomeScreen />);
    expect(screen.getByText('Nothing due today')).toBeTruthy();
  });

  it('opens the date selector sheet and selects a day', async () => {
    const viewModel = makeViewModel({ isDateSheetOpen: true });
    useHomeViewModel.mockReturnValue(viewModel);
    await render(<HomeScreen />);

    await fireEvent.press(screen.getByTestId('home-task-date-selector'));
    expect(viewModel.openDateSheet).toHaveBeenCalled();

    expect(screen.getByText('Show tasks for')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('home-task-date-sheet-3'));
    expect(viewModel.selectDay).toHaveBeenCalledWith('3');
  });

  it('shows the selected day heading and empty state for a future date', async () => {
    useHomeViewModel.mockReturnValue(
      makeViewModel({
        tasks: [],
        tasksHeading: 'Tasks for Sat 19 Dec',
        tasksEmpty: {
          title: 'Nothing due on Sat 19 Dec',
          body: 'Open tasks scheduled for Sat 19 Dec will show here.',
        },
        selectedDay: '3',
        dateSelectorLabel: 'Sat 19 Dec',
      }),
    );
    await render(<HomeScreen />);
    expect(screen.getByText('Tasks for Sat 19 Dec')).toBeTruthy();
    expect(screen.getByText('Nothing due on Sat 19 Dec')).toBeTruthy();
  });
});
