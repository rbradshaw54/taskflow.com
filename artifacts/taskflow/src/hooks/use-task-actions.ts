import { useQueryClient } from '@tanstack/react-query';
import {
  getListTasksQueryKey,
  useCreateTask,
  useDeleteTask,
  useUpdateTask,
  type Task,
  type TaskInput,
} from '@workspace/api-client-react';
import { toast } from 'sonner';

import { errorReason } from '@/lib/errors';
import { toInput } from '@/lib/tasks';

/**
 * All changes to the list. Changes show at once and are put back if saving fails.
 * Uses mutateAsync so every call reports its own result, even when several overlap.
 */
export function useTaskActions() {
  const qc = useQueryClient();
  const { mutateAsync: createAsync } = useCreateTask();
  const { mutateAsync: updateAsync } = useUpdateTask();
  const { mutateAsync: deleteAsync } = useDeleteTask();
  const key = getListTasksQueryKey();

  const patch = (fn: (list: Task[]) => Task[]) =>
    qc.setQueryData<Task[]>(key, (old) => (old ? fn(old) : old));

  const settle = () => {
    if (qc.isMutating() === 0) void qc.invalidateQueries({ queryKey: key });
  };

  async function create(data: TaskInput): Promise<Task | null> {
    try {
      const saved = await createAsync({ data });
      await qc.cancelQueries({ queryKey: key });
      patch((list) => [saved, ...list.filter((t) => t.id !== saved.id)]);
      settle();
      return saved;
    } catch (err) {
      toast.error('That task was not saved', {
        description: `${errorReason(err)} What you typed is still here.`,
      });
      return null;
    }
  }

  async function update(
    task: Task,
    changes: Partial<TaskInput>,
    failure = 'That change was not saved',
  ): Promise<boolean> {
    const data = { ...toInput(task), ...changes };
    await qc.cancelQueries({ queryKey: key });
    patch((list) => list.map((t) => (t.id === task.id ? { ...t, ...data, id: t.id } : t)));
    try {
      await updateAsync({ id: task.id, data });
      return true;
    } catch (err) {
      patch((list) => list.map((t) => (t.id === task.id ? task : t)));
      toast.error(failure, { description: errorReason(err) });
      return false;
    } finally {
      settle();
    }
  }

  const undoable = (message: string, task: Task) =>
    toast(message, {
      description: task.title,
      action: { label: 'Undo', onClick: () => void update(task, toInput(task)) },
    });

  async function toggleDone(task: Task) {
    if (task.status === 'Done') {
      await update(task, { status: 'Doing' });
    } else if (await update(task, { status: 'Done', onHold: false })) {
      undoable('Marked as done', task);
    }
  }

  async function archive(task: Task) {
    const ok = await update(task, {
      para_category: '40_Archives',
      pinned: false,
      onHold: false,
      status: 'Done',
    });
    if (ok) undoable('Moved to Archives', task);
  }

  async function restore(task: Task) {
    try {
      const saved = await createAsync({ data: { ...toInput(task), id: task.id } });
      await qc.cancelQueries({ queryKey: key });
      patch((list) => [saved, ...list.filter((t) => t.id !== saved.id)]);
      settle();
      toast.success('Task is back', { description: task.title });
    } catch (err) {
      toast.error('Could not bring that task back', {
        description: errorReason(err),
        duration: 20_000,
        action: { label: 'Try again', onClick: () => void restore(task) },
      });
    }
  }

  async function remove(task: Task) {
    await qc.cancelQueries({ queryKey: key });
    patch((list) => list.filter((t) => t.id !== task.id));
    try {
      await deleteAsync({ id: task.id });
      toast('Task deleted', {
        description: task.title,
        duration: 10_000,
        action: { label: 'Undo', onClick: () => void restore(task) },
      });
    } catch (err) {
      patch((list) => [task, ...list.filter((t) => t.id !== task.id)]);
      toast.error('That task was not deleted', { description: errorReason(err) });
    } finally {
      settle();
    }
  }

  return {
    create,
    update,
    toggleDone,
    archive,
    remove,
    toggleHold: (t: Task) => update(t, { onHold: !t.onHold }),
    togglePin: (t: Task) => update(t, { pinned: !t.pinned }),
  };
}

export type TaskActions = ReturnType<typeof useTaskActions>;
