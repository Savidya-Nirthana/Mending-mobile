import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';

import { taskKeys } from '../data/queryKeys';
import { updateTaskInPages, type TaskListData } from '../data/taskCache';
import { tasksRepository } from '../data/tasksRepository';
import type { TaskStatus } from '../types';

export interface AcceptSampleJobVariables {
  taskId: string;
  workerNotes?: string;
}

export interface RejectSampleJobVariables {
  taskId: string;
  reason?: string;
}

export interface CompletedSampleJob {
  id: string;
  status: TaskStatus;
  submittedAt: string | null;
}

export interface RejectedSampleJob {
  id: string;
  status: TaskStatus;
  rejectionReason: string | null;
}

/** Marks an accepted sample job as SUBMITTED so the admin dashboard shows it for quotation review. */
export function useAcceptSampleJob(): UseMutationResult<
  CompletedSampleJob,
  Error,
  AcceptSampleJobVariables
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, workerNotes }: AcceptSampleJobVariables) =>
      tasksRepository.completeSampleJob(taskId, workerNotes),
    onSuccess: (result, { taskId, workerNotes }) => {
      queryClient.setQueryData<TaskListData>(taskKeys.list(), (current) => {
        if (!current) return current;
        return updateTaskInPages(current, taskId, (task) => ({
          ...task,
          status: result.status,
          latestSubmission: {
            photoUrl: null,
            note: workerNotes?.trim() || task.instructions,
            submittedAt: result.submittedAt ?? new Date().toISOString(),
            quantity: 0,
          },
          instructions: null,
        }));
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: taskKeys.list() });
    },
  });
}

/** Marks a sample job as REJECTED so the admin dashboard shows it for manual quotation rejection. */
export function useRejectSampleJob(): UseMutationResult<
  RejectedSampleJob,
  Error,
  RejectSampleJobVariables
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, reason }: RejectSampleJobVariables) =>
      tasksRepository.rejectTask(taskId, reason),
    onSuccess: (result, { taskId }) => {
      queryClient.setQueryData<TaskListData>(taskKeys.list(), (current) => {
        if (!current) return current;
        return updateTaskInPages(current, taskId, (task) => ({
          ...task,
          status: result.status,
          rejectionReason: result.rejectionReason,
        }));
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: taskKeys.list() });
    },
  });
}
