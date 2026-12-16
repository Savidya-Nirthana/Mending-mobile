import {
  balanceBreakdown,
  greetingFor,
  homeTaskDateFor,
  homeTaskDateLabel,
  homeTaskDateOption,
  homeTasksEmptyMessage,
  homeTasksHeading,
} from '../homeRules';

describe('greetingFor', () => {
  it.each([
    [6, 'Good morning,'],
    [11, 'Good morning,'],
    [12, 'Good afternoon,'],
    [16, 'Good afternoon,'],
    [17, 'Good evening,'],
    [23, 'Good evening,'],
  ])('at %i:00 says %s', (hour, greeting) => {
    expect(greetingFor(hour)).toBe(greeting);
  });
});

describe('balanceBreakdown', () => {
  it('shows Total Paid in Rs.', () => {
    expect(balanceBreakdown({ approved: 25560, withdrawn: 10000, pending: 0 })).toBe(
      'Total Paid: Rs. 10,000',
    );
  });

  it('names a held request when one is waiting', () => {
    expect(balanceBreakdown({ approved: 25560, withdrawn: 10000, pending: 5000 })).toBe(
      'Total Paid: Rs. 10,000 · Held: Rs. 5,000',
    );
  });
});

describe('Home task date selector rules', () => {
  const today = '2026-12-16';

  it('resolves calendar dates for today and the next 3 days', () => {
    expect(homeTaskDateFor('0', today)).toBe('2026-12-16');
    expect(homeTaskDateFor('1', today)).toBe('2026-12-17');
    expect(homeTaskDateFor('2', today)).toBe('2026-12-18');
    expect(homeTaskDateFor('3', today)).toBe('2026-12-19');
  });

  it('formats section headings for each offset', () => {
    expect(homeTasksHeading('0', today)).toBe("Today's tasks");
    expect(homeTasksHeading('1', today)).toBe("Tomorrow's tasks");
    expect(homeTasksHeading('2', today)).toBe('Tasks for Fri 18 Dec');
    expect(homeTasksHeading('3', today)).toBe('Tasks for Sat 19 Dec');
  });

  it('formats the dropdown button label', () => {
    expect(homeTaskDateLabel('0', today)).toBe('Today · Wed 16 Dec');
    expect(homeTaskDateLabel('1', today)).toBe('Tomorrow · Thu 17 Dec');
    expect(homeTaskDateLabel('2', today)).toBe('Fri 18 Dec');
    expect(homeTaskDateLabel('3', today)).toBe('Sat 19 Dec');
  });

  it('formats option sheet rows with task counts', () => {
    expect(homeTaskDateOption('0', today, 2)).toEqual({
      value: '0',
      label: 'Today',
      detail: 'Wed 16 Dec · 2 tasks',
    });
    expect(homeTaskDateOption('1', today, 1)).toEqual({
      value: '1',
      label: 'Tomorrow',
      detail: 'Thu 17 Dec · 1 task',
    });
    expect(homeTaskDateOption('2', today, 0)).toEqual({
      value: '2',
      label: 'Fri 18 Dec',
      detail: 'No tasks',
    });
    expect(homeTaskDateOption('3', today, 3)).toEqual({
      value: '3',
      label: 'Sat 19 Dec',
      detail: '3 tasks',
    });
  });

  it('returns contextual empty state messages', () => {
    expect(homeTasksEmptyMessage('0', today)).toEqual({
      title: 'Nothing due today',
      body: 'Tasks due today and anything overdue will show here.',
    });
    expect(homeTasksEmptyMessage('1', today)).toEqual({
      title: 'Nothing due tomorrow',
      body: 'Open tasks scheduled for tomorrow will show here.',
    });
    expect(homeTasksEmptyMessage('2', today)).toEqual({
      title: 'Nothing due on Fri 18 Dec',
      body: 'Open tasks scheduled for Fri 18 Dec will show here.',
    });
  });
});
