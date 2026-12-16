import { act, renderHook } from '@testing-library/react-native';

import { makeTask } from '@/features/tasks/__fixtures__/taskFixtures';

import { useHomeViewModel } from '../useHomeViewModel';

const today = '2026-12-16';

const mockTasks = [
  makeTask({ id: 't-overdue', status: 'ACCEPTED', dueDate: '2026-12-14' }),
  makeTask({ id: 't-today', status: 'ASSIGNED', dueDate: today }),
  makeTask({ id: 't-tomorrow', status: 'ASSIGNED', dueDate: '2026-12-17' }),
  makeTask({ id: 't-day3', status: 'ACCEPTED', dueDate: '2026-12-19' }),
  makeTask({ id: 't-day3-done', status: 'SUBMITTED', dueDate: '2026-12-19' }),
];

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn() },
}));

jest.mock('@/shared/lib/logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

jest.mock('@/features/auth', () => ({
  useSessionUser: () => ({ employeeId: 'emp-1', role: 'EMPLOYEE' }),
}));

jest.mock('@/features/profile', () => ({
  useProfileQuery: () => ({ data: { name: 'Test User', imageUrl: null }, refetch: jest.fn() }),
}));

jest.mock('@/features/earnings', () => ({
  periodFor: () => ({ start: '2026-12-01', end: '2026-12-31' }),
  summarizePeriod: () => ({ items: 10, acceptedItems: 8, estimated: 1000 }),
  useSalaryQuery: () => ({ data: { approved: [] } }),
}));

jest.mock('@/features/withdrawals', () => ({
  useWithdrawableBalance: () => ({
    hasData: true,
    isError: false,
    available: 1000,
    approved: 1000,
    withdrawn: 0,
    pending: 0,
    salaryPending: 1000,
    salaryPaid: 0,
    allowancePending: 0,
    allowanceGiven: 0,
    refetch: jest.fn(),
  }),
}));

jest.mock('@/features/submission', () => ({
  uploadBadgeFor: jest.fn(),
  useSyncPill: () => ({ status: 'synced', pendingCount: 0, failedCount: 0 }),
  useTaskUploadStatuses: () => new Map(),
}));

jest.mock('@/features/tasks', () => {
  const actual = jest.requireActual<typeof import('@/features/tasks')>('@/features/tasks');
  return {
    ...actual,
    useTasks: () => ({
      tasks: mockTasks,
      hasData: true,
      isError: false,
      isPaused: false,
      refetch: jest.fn(),
    }),
  };
});

jest.mock('@/shared/hooks/useIsOnline', () => ({ useIsOnline: () => true }));
jest.mock('@/shared/hooks/useToday', () => ({ useToday: () => today }));

describe('useHomeViewModel', () => {
  it('defaults to today and overdue tasks, and switches across the next 3 days', async () => {
    const { result } = await renderHook(() => useHomeViewModel());

    expect(result.current.selectedDay).toBe('0');
    expect(result.current.tasksHeading).toBe("Today's tasks");
    expect(result.current.dateSelectorLabel).toBe('Today · Wed 16 Dec');
    expect(result.current.tasks.map((item) => item.task.id)).toEqual(['t-today', 't-overdue']);
    expect(result.current.dateOptions).toEqual([
      { value: '0', label: 'Today', detail: 'Wed 16 Dec · 2 tasks' },
      { value: '1', label: 'Tomorrow', detail: 'Thu 17 Dec · 1 task' },
      { value: '2', label: 'Fri 18 Dec', detail: 'No tasks' },
      { value: '3', label: 'Sat 19 Dec', detail: '1 task' },
    ]);

    await act(() => {
      result.current.openDateSheet();
    });
    expect(result.current.isDateSheetOpen).toBe(true);

    await act(() => {
      result.current.selectDay('1');
    });
    expect(result.current.isDateSheetOpen).toBe(false);
    expect(result.current.selectedDay).toBe('1');
    expect(result.current.tasksHeading).toBe("Tomorrow's tasks");
    expect(result.current.dateSelectorLabel).toBe('Tomorrow · Thu 17 Dec');
    expect(result.current.tasks.map((item) => item.task.id)).toEqual(['t-tomorrow']);

    await act(() => {
      result.current.selectDay('2');
    });
    expect(result.current.tasks).toEqual([]);
    expect(result.current.tasksEmpty).toEqual({
      title: 'Nothing due on Fri 18 Dec',
      body: 'Open tasks scheduled for Fri 18 Dec will show here.',
    });

    await act(() => {
      result.current.selectDay('3');
    });
    expect(result.current.tasksHeading).toBe('Tasks for Sat 19 Dec');
    expect(result.current.tasks.map((item) => item.task.id)).toEqual(['t-day3']);
  });
});
