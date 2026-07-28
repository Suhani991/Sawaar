import { useState } from 'react';
import { taskApi } from '@/api/task.api';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { TextArea } from '@components/ui/TextArea';
import { Select } from '@components/ui/Select';
import { Card } from '@components/ui/Card';
import { getApiErrorMessage } from '@utils/apiError';
import { COLLABORATION_ROLE_LABELS, type CollaborationMember } from '@/types/collaboration.types';
import type { Task, TaskPriority } from '@/types/task.types';

interface CreateTaskModalProps {
  collaborationId: string;
  members: CollaborationMember[];
  onClose: () => void;
  onCreated: (task: Task) => void;
}

export function CreateTaskModal({ collaborationId, members, onClose, onCreated }: CreateTaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignedMemberId, setAssignedMemberId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(): Promise<void> {
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const task = await taskApi.createTask(collaborationId, {
        title: title.trim(),
        description: description.trim() || undefined,
        assignedMemberId: assignedMemberId || undefined,
        priority,
        dueDate: dueDate || undefined,
      });
      onCreated(task);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create the task.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-ivory/80 px-4 py-10">
      <Card className="w-full max-w-md">
        <h2 className="font-display text-lg font-semibold text-clay">New Task</h2>
        <div className="mt-4 flex flex-col gap-4">
          <Input name="title" label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <TextArea name="description" label="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
          <Select name="priority" label="Priority" value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </Select>
          <Input name="dueDate" label="Due date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          <Select
            name="assignedMemberId"
            label="Assign to"
            value={assignedMemberId}
            onChange={(event) => setAssignedMemberId(event.target.value)}
          >
            <option value="">Unassigned</option>
            {members.map((member) => (
              <option key={member.id} value={member.designer.userId}>
                {member.designer.displayName} ({member.customRoleLabel ?? COLLABORATION_ROLE_LABELS[member.role]})
              </option>
            ))}
          </Select>

          {error && <p className="text-sm text-terracotta">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting}>
              Create Task
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
