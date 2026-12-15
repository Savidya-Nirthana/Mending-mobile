import { router } from 'expo-router';
import { useState } from 'react';

import {
  retryUpload as retryQueuedUpload,
  uploadBadgeFor,
  useSyncPill,
  useTaskUpload,
  type SyncPillState,
  type TaskUploadInfo,
  type UploadBadge,
} from '@/features/submission';
import { toApiError, type ApiError } from '@/shared/api/apiError';
import { useIsOnline } from '@/shared/hooks/useIsOnline';
import { useToday } from '@/shared/hooks/useToday';
import { formatRelativeDayMonth, type CalendarDate } from '@/shared/utils/date';
import { CURRENCY, displayCurrency, formatAmount, formatCount } from '@/shared/utils/number';

import { flattenTaskPages } from '../data/taskCache';
import {
  acceptLocally,
  canAcceptTask,
  canSubmitTask,
  getProgressCounts,
  isBeforeTaskDay,
  isOverdue,
  type ProgressCounts,
} from '../domain/taskRules';
import { getDueLabel, getTaskBadge, type TaskBadge } from '../domain/taskStatus';
import { WORK_UNIT, type AllowanceStatus, type Task, type TaskAllowance } from '../types';

import { useAcceptTask } from './useAcceptTask';
import { usePendingAccepts } from './usePendingAccepts';
import { useAcceptSampleJob, useRejectSampleJob } from './useSampleDecision';
import { useTaskListQuery } from './useTaskListQuery';

export type TaskDetailState = 'loading' | 'waitingForNetwork' | 'error' | 'notFound' | 'ready';

export interface TaskDetailFact {
  /** List key when labels can repeat (work items); defaults to the label. */
  id?: string;
  label: string;
  value: string;
  isAlert?: boolean;
  onPress?: () => void;
  testID?: string;
}

/** The pieces recorded per service, under its own title. */
export interface TaskWorkSection {
  title: string;
  rows: TaskDetailFact[];
}

/** The blue (or neutral) line under the progress tiles: what happens next for this task. */
export interface TaskStatusNote {
  tone: 'info' | 'warning';
  message: string;
}

/** The designs' wording (E 3.2): the supervisor's review is what records the day's output. */
const SUPERVISOR_RECORDS = 'Your supervisor records your daily output.';

function statusNoteFor(task: Task, today: CalendarDate): TaskStatusNote | null {
  switch (task.status) {
    case 'ASSIGNED':
      return {
        tone: 'info',
        message:
          task.type === 'SAMPLE'
            ? 'Accept the task to start this sample.'
            : `Accept the task to start. ${SUPERVISOR_RECORDS}`,
      };
    case 'ACCEPTED':
    case 'IN_PROGRESS':
      // The backend refuses a photo or a submission before the task's day.
      if (isBeforeTaskDay(task, today)) {
        return {
          tone: 'info',
          message:
            task.type === 'SAMPLE'
              ? `You can accept or reject this sample job from ${formatRelativeDayMonth(task.dueDate, today)}.`
              : `You can submit this task from ${formatRelativeDayMonth(task.dueDate, today)}. ${SUPERVISOR_RECORDS}`,
        };
      }
      return {
        tone: 'info',
        message:
          task.type === 'SAMPLE'
            ? 'After completing the sample, tap Accept job or Reject job for admin review.'
            : `When you finish, photograph the signed tally sheet and submit your count. ${SUPERVISOR_RECORDS}`,
      };
    case 'SUBMITTED':
      return {
        tone: 'info',
        message:
          task.type === 'SAMPLE'
            ? 'Sample job accepted and sent to the admin dashboard for quotation review.'
            : `Submitted. ${SUPERVISOR_RECORDS}`,
      };
    case 'REVIEWED':
      return null;
    case 'REJECTED':
      return {
        tone: 'warning',
        message:
          task.type === 'SAMPLE'
            ? task.rejectionReason
              ? `Sample job rejected and sent for admin review: ${task.rejectionReason}`
              : 'Sample job rejected and sent for admin review.'
            : task.rejectionReason
              ? `You declined this task: ${task.rejectionReason}`
              : 'You declined this task.',
      };
    case 'CANCELLED':
      return { tone: 'warning', message: 'This task was cancelled.' };
  }
}

const ALLOWANCE_STATUS_LABELS: Record<AllowanceStatus, string> = {
  PENDING: 'Pending',
  GIVEN: 'Given',
  CANCELLED: 'Cancelled',
};

/** "Rs. 1,500 · Given". */
function allowanceLabel(allowance: TaskAllowance): string {
  const amount = `${displayCurrency(allowance.currency)} ${formatAmount(allowance.amount)}`;
  return `${amount} · ${ALLOWANCE_STATUS_LABELS[allowance.status]}`;
}

/** Assigned services before submission, or recorded pieces per service once submitted. */
function workSectionFor(task: Task): TaskWorkSection | null {
  if (task.type === 'ORDER' && !task.latestSubmission) {
    if (task.workLines.length === 0) return null;
    return {
      title: task.workLines.length > 1 ? 'Assigned services' : 'Assigned service',
      rows: task.workLines.map((line) => {
        const parts = [line.serviceName, line.garmentDescription].filter(
          (part, index, all): part is string => part !== null && all.indexOf(part) === index,
        );
        return {
          id: line.orderLineId,
          label: parts.join(' · ') || 'Service',
          value:
            line.unitRate === null ? 'Assigned' : `${CURRENCY} ${formatAmount(line.unitRate)} / pc`,
        };
      }),
    };
  }
  if (task.workItems.length === 0) return null;
  if (task.type === 'SAMPLE') {
    const statusLabel =
      task.status === 'REVIEWED'
        ? 'Approved'
        : task.status === 'SUBMITTED'
          ? 'Accepted'
          : task.status === 'REJECTED'
            ? 'Rejected'
            : 'Sample';
    return {
      title: 'Sample tasks',
      rows: task.workItems.map((item) => {
        const parts = [item.serviceName, item.garmentDescription].filter(
          (part, index, all): part is string => part !== null && all.indexOf(part) === index,
        );
        return {
          id: item.id,
          label: parts.join(' · ') || 'Sample service',
          value: statusLabel,
        };
      }),
    };
  }
  return {
    title: 'Work recorded',
    rows: task.workItems.map((item) => {
      const pieces = `${formatCount(item.quantity)} ${WORK_UNIT}`;
      const parts = [item.serviceName, item.garmentDescription].filter(
        (part, index, all): part is string => part !== null && all.indexOf(part) === index,
      );
      return {
        id: item.id,
        label: parts.join(' · ') || 'Work',
        value:
          item.amount === null ? pieces : `${pieces} · ${CURRENCY} ${formatAmount(item.amount)}`,
      };
    }),
  };
}

function factsFor(
  task: Task,
  today: CalendarDate,
  openDailyExpenses: () => void,
): TaskDetailFact[] {
  const facts: TaskDetailFact[] = [];
  if (task.location) facts.push({ label: 'Location', value: task.location });
  const due = getDueLabel(task, today);
  facts.push({
    label: 'Due',
    value: due.isOverdue
      ? `${formatRelativeDayMonth(task.dueDate, today)} · ${due.label}`
      : formatRelativeDayMonth(task.dueDate, today),
    isAlert: due.isOverdue,
  });
  const style = [task.garment.description, task.garment.color].filter(Boolean).join(' · ');
  if (style) facts.push({ label: 'Style', value: style });
  if (task.garment.styleNumber) facts.push({ label: 'Style no.', value: task.garment.styleNumber });
  if (task.garment.size) facts.push({ label: 'Sizes', value: task.garment.size });
  if (task.type === 'SAMPLE') facts.push({ label: 'Type', value: 'Sample job' });
  if (task.productionNumber) facts.push({ label: 'Production no.', value: task.productionNumber });
  if (task.allowance) {
    facts.push({
      label: 'Daily expense',
      value: allowanceLabel(task.allowance),
      onPress: openDailyExpenses,
      testID: 'task-daily-expense',
    });
  }
  return facts;
}

export interface TaskDetailViewModel {
  state: TaskDetailState;
  task: Task | null;
  today: CalendarDate;
  isOverdue: boolean;
  /** Header title and subtitle: the order number and the customer. */
  heading: string;
  customerName: string | null;
  badge: TaskBadge | null;
  facts: TaskDetailFact[];
  /** Pieces per service once submitted, or a sample job's lines. */
  workSection: TaskWorkSection | null;
  /** The submitted photo, when there is one. */
  photos: string[];
  progress: ProgressCounts | null;
  statusNote: TaskStatusNote | null;
  canAccept: boolean;
  /** Accepted SAMPLE task ready for Accept job / Reject job decision. */
  canDecideSample: boolean;
  /** Accepted ORDER work with no submission on its way. */
  canSubmit: boolean;
  /** The submission failed: a new photo and counts replace it. */
  canRetake: boolean;
  /** The task's submission while it is on its way to the server (brief §13: "Submitting"). */
  upload: TaskUploadInfo | null;
  uploadBadge: UploadBadge | null;
  isOnline: boolean;
  syncPill: SyncPillState;
  isAccepting: boolean;
  isAcceptingSampleJob: boolean;
  isRejectingSampleJob: boolean;
  /** Accepted on this device while offline; the server hears about it when the network returns. */
  isAcceptQueued: boolean;
  acceptError: string | null;
  sampleDecisionError: string | null;
  loadError: ApiError | null;
  isRefreshing: boolean;
  accept: () => void;
  acceptSampleJob: (workerNotes?: string) => void;
  rejectSampleJob: (reason?: string) => void;
  completeTask: () => void;
  retryUpload: () => void;
  openSyncCenter: () => void;
  refresh: () => void;
  retry: () => void;
  goBack: () => void;
}

/**
 * Task detail (E 3.2, plus the accept and photo-submit actions the backend supports). There is no single-task endpoint (API_CONTRACT Gap 11), so the task is
 * read from the cached list, and refreshing refetches the list.
 */
export function useTaskDetailViewModel(taskId: string): TaskDetailViewModel {
  const query = useTaskListQuery();
  const acceptTask = useAcceptTask();
  const acceptSampleJobMutation = useAcceptSampleJob();
  const rejectSampleJobMutation = useRejectSampleJob();
  const pendingAccepts = usePendingAccepts();
  const upload = useTaskUpload(taskId);
  const isOnline = useIsOnline();
  const syncPill = useSyncPill();
  const today = useToday();
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);

  const pending = pendingAccepts.get(taskId);
  const cached = flattenTaskPages(query.data).find((candidate) => candidate.id === taskId) ?? null;
  const task = cached && pending ? acceptLocally(cached, pending.acceptedAt) : cached;

  let state: TaskDetailState = 'ready';
  if (!task) {
    if (query.data !== undefined) state = 'notFound';
    else if (query.isError) state = 'error';
    else if (query.fetchStatus === 'paused') state = 'waitingForNetwork';
    else state = 'loading';
  }

  const canAccept = task !== null && pending === undefined && canAcceptTask(task);
  const isSubmittable = task !== null && canSubmitTask(task) && !isBeforeTaskDay(task, today);
  const isSample = task?.type === 'SAMPLE';
  const canDecideSample = isSample && isSubmittable;

  const openDailyExpenses = (): void => {
    router.push('/earnings/allowances');
  };

  const sampleDecisionError = acceptSampleJobMutation.isError
    ? toApiError(acceptSampleJobMutation.error).message
    : rejectSampleJobMutation.isError
      ? toApiError(rejectSampleJobMutation.error).message
      : null;

  return {
    state,
    task,
    today,
    isOverdue: task !== null && isOverdue(task, today),
    heading: task?.orderNumber ?? 'Task details',
    customerName: task?.customerName ?? null,
    badge: task ? getTaskBadge(task, today) : null,
    facts: task ? factsFor(task, today, openDailyExpenses) : [],
    workSection: task ? workSectionFor(task) : null,
    photos: task?.latestSubmission?.photoUrl ? [task.latestSubmission.photoUrl] : [],
    progress: task && task.type !== 'SAMPLE' ? getProgressCounts(task) : null,
    statusNote: task ? statusNoteFor(task, today) : null,
    canAccept,
    canDecideSample,
    canSubmit: !isSample && isSubmittable && upload === null,
    canRetake: !isSample && isSubmittable && upload?.status === 'failed',
    upload,
    uploadBadge: upload ? uploadBadgeFor(upload.status) : null,
    isOnline,
    syncPill,
    isAccepting: pending !== undefined && !pending.isPaused,
    isAcceptingSampleJob: acceptSampleJobMutation.isPending,
    isRejectingSampleJob: rejectSampleJobMutation.isPending,
    isAcceptQueued: pending?.isPaused ?? false,
    acceptError: acceptTask.isError ? toApiError(acceptTask.error).message : null,
    sampleDecisionError,
    loadError: state === 'error' ? toApiError(query.error) : null,
    isRefreshing: isPullRefreshing,
    accept: () => {
      if (canAccept) acceptTask.mutate({ taskId });
    },
    acceptSampleJob: (workerNotes?: string) => {
      if (canDecideSample) acceptSampleJobMutation.mutate({ taskId, workerNotes });
    },
    rejectSampleJob: (reason?: string) => {
      if (canDecideSample) rejectSampleJobMutation.mutate({ taskId, reason });
    },
    completeTask: () => {
      if (task?.type === 'SAMPLE') {
        router.push({ pathname: '/submit/[id]', params: { id: taskId } });
      } else {
        router.push({ pathname: '/capture/[id]', params: { id: taskId } });
      }
    },
    retryUpload: () => {
      if (upload) retryQueuedUpload(upload.itemId);
    },
    openSyncCenter: () => {
      router.push('/sync');
    },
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
      else router.replace('/tasks');
    },
  };
}
