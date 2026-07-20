import { useEffect, useState } from 'react';
import { taskApi } from '@/api/task.api';
import { collaborationApi } from '@/api/collaboration.api';
import { Button } from '@components/ui/Button';
import { Spinner } from '@components/ui/Spinner';
import { TaskCard } from '@components/collaborations/TaskCard';
import { CreateTaskModal } from '@components/collaborations/CreateTaskModal';
import { TaskDetailModal } from '@components/collaborations/TaskDetailModal';
import { getApiErrorMessage } from '@utils/apiError';
import type { CollaborationMember } from '@/types/collaboration.types';
import { TASK_BOARD_COLUMNS, TASK_STATUS_LABELS, type Task, type TaskStatus } from '@/types/task.types';

interface KanbanBoardProps {
  collaborationId: string;
}

export function KanbanBoard({ collaborationId }: KanbanBoardProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<CollaborationMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  useEffect(() => {
    Promise.all([taskApi.listBoard(collaborationId), collaborationApi.listMembers(collaborationId)])
      .then(([boardTasks, boardMembers]) => {
        setTasks(boardTasks);
        setMembers(boardMembers);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load the board.')))
      .finally(() => setIsLoading(false));
  }, [collaborationId]);

  function handleTaskUpdated(updated: Task): void {
    setTasks((current) => current.map((task) => (task.id === updated.id ? updated : task)));
    setSelectedTask(updated);
  }

  function handleTaskDeleted(taskId: string): void {
    setTasks((current) => current.filter((task) => task.id !== taskId));
    setSelectedTask(null);
  }

  async function handleQuickStatusChange(task: Task, status: TaskStatus): Promise<void> {
    try {
      const updated = await taskApi.updateTaskStatus(task.id, status);
      setTasks((current) => current.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not move the task.'));
    }
  }

  if (isLoading) {
    return <Spinner label="Loading board…" />;
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-lg text-ivory-50">Task Board</h2>
        <Button onClick={() => setShowCreateModal(true)}>New Task</Button>
      </div>

      {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {TASK_BOARD_COLUMNS.map((column) => {
          const columnTasks = tasks.filter((task) => task.status === column);
          return (
            <div key={column} className="flex flex-col gap-3">
              <h3 className="text-xs font-medium uppercase tracking-wide text-ivory-500">
                {TASK_STATUS_LABELS[column]} ({columnTasks.length})
              </h3>
              <div className="flex flex-col gap-2">
                {columnTasks.map((task) => (
                  <div key={task.id} className="flex flex-col gap-1">
                    <TaskCard task={task} members={members} onOpen={() => setSelectedTask(task)} />
                    <div className="flex gap-1">
                      {TASK_BOARD_COLUMNS.filter((s) => s !== column).map((target) => (
                        <button
                          key={target}
                          type="button"
                          onClick={() => handleQuickStatusChange(task, target)}
                          className="rounded bg-obsidian-700 px-1.5 py-0.5 text-[10px] text-ivory-400 hover:text-gold-300"
                        >
                          → {TASK_STATUS_LABELS[target]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {showCreateModal && (
        <CreateTaskModal
          collaborationId={collaborationId}
          members={members}
          onClose={() => setShowCreateModal(false)}
          onCreated={(task) => {
            setTasks((current) => [...current, task]);
            setShowCreateModal(false);
          }}
        />
      )}

      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          members={members}
          onClose={() => setSelectedTask(null)}
          onUpdated={handleTaskUpdated}
          onDeleted={handleTaskDeleted}
        />
      )}
    </div>
  );
}
