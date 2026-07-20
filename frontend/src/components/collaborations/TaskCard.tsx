import { Badge } from '@components/ui/Badge';
import { Card } from '@components/ui/Card';
import type { CollaborationMember } from '@/types/collaboration.types';
import type { Task, TaskPriority } from '@/types/task.types';

const PRIORITY_TONE: Record<TaskPriority, 'gold' | 'neutral' | 'success' | 'danger'> = {
  low: 'neutral',
  medium: 'gold',
  high: 'danger',
  urgent: 'danger',
};

interface TaskCardProps {
  task: Task;
  members: CollaborationMember[];
  onOpen: () => void;
}

export function TaskCard({ task, members, onOpen }: TaskCardProps) {
  const assignee = members.find((member) => member.designer.userId === task.assignedMemberId);

  return (
    <Card className="cursor-pointer !p-3" onClick={onOpen}>
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-medium text-ivory-50">{task.title}</h4>
        <Badge tone={PRIORITY_TONE[task.priority]} className="shrink-0 capitalize">
          {task.priority}
        </Badge>
      </div>
      {task.dueDate && (
        <p className="mt-1 text-xs text-ivory-500">Due {new Date(task.dueDate).toLocaleDateString()}</p>
      )}
      {assignee && <p className="mt-1 text-xs text-gold-400">@{assignee.designer.username}</p>}
      <div className="mt-2 flex items-center gap-3 text-xs text-ivory-500">
        {task.commentsCount > 0 && <span>💬 {task.commentsCount}</span>}
        {task.attachmentsCount > 0 && <span>📎 {task.attachmentsCount}</span>}
      </div>
    </Card>
  );
}
