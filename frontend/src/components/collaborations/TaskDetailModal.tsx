import { useEffect, useState } from 'react';
import { taskApi } from '@/api/task.api';
import { Button } from '@components/ui/Button';
import { TextArea } from '@components/ui/TextArea';
import { Select } from '@components/ui/Select';
import { Card } from '@components/ui/Card';
import { Spinner } from '@components/ui/Spinner';
import { getApiErrorMessage } from '@utils/apiError';
import { COLLABORATION_ROLE_LABELS, type CollaborationMember } from '@/types/collaboration.types';
import { TASK_BOARD_COLUMNS, TASK_STATUS_LABELS, type Task, type TaskComment, type TaskAttachment } from '@/types/task.types';

interface TaskDetailModalProps {
  task: Task;
  members: CollaborationMember[];
  onClose: () => void;
  onUpdated: (task: Task) => void;
  onDeleted: (taskId: string) => void;
}

export function TaskDetailModal({ task, members, onClose, onUpdated, onDeleted }: TaskDetailModalProps) {
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([taskApi.listComments(task.id), taskApi.listAttachments(task.id)])
      .then(([commentsResult, attachmentsResult]) => {
        setComments(commentsResult);
        setAttachments(attachmentsResult);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load task details.')))
      .finally(() => setIsLoading(false));
  }, [task.id]);

  async function handleStatusChange(status: Task['status']): Promise<void> {
    try {
      const updated = await taskApi.updateTaskStatus(task.id, status);
      onUpdated(updated);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update the task status.'));
    }
  }

  async function handleAssigneeChange(assignedMemberId: string): Promise<void> {
    if (!assignedMemberId) return;
    try {
      const updated = await taskApi.updateTask(task.id, { assignedMemberId });
      onUpdated(updated);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not reassign the task.'));
    }
  }

  async function handleAddComment(): Promise<void> {
    if (!newComment.trim()) return;
    setIsSubmitting(true);
    try {
      const comment = await taskApi.addComment(task.id, newComment);
      setComments((current) => [...current, comment]);
      setNewComment('');
      onUpdated({ ...task, commentsCount: task.commentsCount + 1 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not post the comment.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUploadAttachment(files: FileList | null): Promise<void> {
    if (!files || files.length === 0) return;
    setIsSubmitting(true);
    try {
      const uploaded = await taskApi.addAttachments(task.id, Array.from(files));
      setAttachments((current) => [...uploaded, ...current]);
      onUpdated({ ...task, attachmentsCount: task.attachmentsCount + uploaded.length });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not upload the attachment.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(): Promise<void> {
    if (!window.confirm('Delete this task?')) return;
    try {
      await taskApi.deleteTask(task.id);
      onDeleted(task.id);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete the task.'));
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-obsidian-950/80 px-4 py-10">
      <Card className="w-full max-w-lg">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-gold-400">{task.title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ivory-400 hover:text-ivory-100">
            ×
          </button>
        </div>

        {task.description && <p className="mt-2 text-sm text-ivory-300">{task.description}</p>}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select label="Status" value={task.status} onChange={(event) => handleStatusChange(event.target.value as Task['status'])}>
            {TASK_BOARD_COLUMNS.map((status) => (
              <option key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
          <Select
            label="Assigned to"
            value={task.assignedMemberId ?? ''}
            onChange={(event) => handleAssigneeChange(event.target.value)}
          >
            <option value="" disabled>
              Unassigned
            </option>
            {members.map((member) => (
              <option key={member.id} value={member.designer.userId}>
                {member.designer.displayName} ({member.customRoleLabel ?? COLLABORATION_ROLE_LABELS[member.role]})
              </option>
            ))}
          </Select>
        </div>

        {isLoading ? (
          <Spinner label="Loading task…" />
        ) : (
          <>
            <div className="mt-4">
              <h3 className="text-xs font-medium uppercase tracking-wide text-ivory-500">Attachments</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {attachments.map((attachment) => (
                  <a
                    key={attachment.id}
                    href={attachment.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md bg-obsidian-700 px-2 py-1 text-xs text-gold-300 hover:underline"
                  >
                    {attachment.filename}
                  </a>
                ))}
              </div>
              <input
                type="file"
                multiple
                onChange={(event) => handleUploadAttachment(event.target.files)}
                className="mt-2 text-xs text-ivory-400"
              />
            </div>

            <div className="mt-4 border-t border-obsidian-600/60 pt-4">
              <h3 className="text-xs font-medium uppercase tracking-wide text-ivory-500">Comments</h3>
              <div className="mt-2 flex flex-col gap-2">
                {comments.length === 0 ? (
                  <p className="text-sm text-ivory-500">No comments yet.</p>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="text-sm text-ivory-200">
                      {comment.text}
                    </div>
                  ))
                )}
              </div>
              <div className="mt-2 flex gap-2">
                <TextArea
                  aria-label="Add a comment"
                  value={newComment}
                  onChange={(event) => setNewComment(event.target.value)}
                  className="min-h-[2.5rem] flex-1"
                />
                <Button onClick={handleAddComment} isLoading={isSubmitting}>
                  Post
                </Button>
              </div>
            </div>
          </>
        )}

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <div className="mt-4 flex justify-end border-t border-obsidian-600/60 pt-4">
          <Button variant="danger" onClick={handleDelete}>
            Delete Task
          </Button>
        </div>
      </Card>
    </div>
  );
}
