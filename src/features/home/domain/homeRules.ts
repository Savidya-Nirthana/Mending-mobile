import { formatWeekdayDate, shiftCalendarDate, type CalendarDate } from '@/shared/utils/date';
import { formatCount, formatMoney } from '@/shared/utils/number';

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

/** Day offsets offered in the Home tasks date selector: today plus the next 3 days. */
export const HOME_TASK_DAY_OFFSETS = ['0', '1', '2', '3'] as const;

export type HomeTaskDayOffset = (typeof HOME_TASK_DAY_OFFSETS)[number];

/** Calendar date for a Home task day offset. */
export function homeTaskDateFor(offset: HomeTaskDayOffset, today: CalendarDate): CalendarDate {
  return shiftCalendarDate(today, Number(offset));
}

/** Section header title for the selected Home task day. */
export function homeTasksHeading(offset: HomeTaskDayOffset, today: CalendarDate): string {
  if (offset === '0') return "Today's tasks";
  if (offset === '1') return "Tomorrow's tasks";
  return `Tasks for ${formatWeekdayDate(homeTaskDateFor(offset, today))}`;
}

/** Selected value label shown inside the Home task date dropdown button. */
export function homeTaskDateLabel(offset: HomeTaskDayOffset, today: CalendarDate): string {
  const formatted = formatWeekdayDate(homeTaskDateFor(offset, today));
  if (offset === '0') return `Today · ${formatted}`;
  if (offset === '1') return `Tomorrow · ${formatted}`;
  return formatted;
}

function taskCountLabel(count: number): string {
  if (count === 0) return 'No tasks';
  return `${formatCount(count)} ${count === 1 ? 'task' : 'tasks'}`;
}

/** Option row for the Home task date selector sheet. */
export function homeTaskDateOption(
  offset: HomeTaskDayOffset,
  today: CalendarDate,
  taskCount: number,
): { value: HomeTaskDayOffset; label: string; detail: string } {
  const formatted = formatWeekdayDate(homeTaskDateFor(offset, today));
  const countText = taskCountLabel(taskCount);
  if (offset === '0') {
    return { value: offset, label: 'Today', detail: `${formatted} · ${countText}` };
  }
  if (offset === '1') {
    return { value: offset, label: 'Tomorrow', detail: `${formatted} · ${countText}` };
  }
  return { value: offset, label: formatted, detail: countText };
}

/** Empty state title and body for the selected Home task day. */
export function homeTasksEmptyMessage(
  offset: HomeTaskDayOffset,
  today: CalendarDate,
): { title: string; body: string } {
  if (offset === '0') {
    return {
      title: 'Nothing due today',
      body: 'Tasks due today and anything overdue will show here.',
    };
  }
  if (offset === '1') {
    return {
      title: 'Nothing due tomorrow',
      body: 'Open tasks scheduled for tomorrow will show here.',
    };
  }
  const formatted = formatWeekdayDate(homeTaskDateFor(offset, today));
  return {
    title: `Nothing due on ${formatted}`,
    body: `Open tasks scheduled for ${formatted} will show here.`,
  };
}
