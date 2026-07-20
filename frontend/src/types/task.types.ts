export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  completed: 'Completed',
};

export const TASK_BOARD_COLUMNS: TaskStatus[] = ['todo', 'in_progress', 'review', 'completed'];

export interface Task {
  id: string;
  collaborationId: string;
  title: string;
  description: string | null;
  assignedMemberId: string | null;
  createdBy: string;
  priority: TaskPriority;
  dueDate: string | null;
  status: TaskStatus;
  commentsCount: number;
  attachmentsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string;
  text: string;
  createdAt: string;
}

export type AttachmentType = 'image' | 'video' | 'raw';

export interface TaskAttachment {
  id: string;
  taskId: string;
  uploadedBy: string;
  type: AttachmentType;
  url: string;
  filename: string;
  bytes: number | null;
  createdAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  assignedMemberId?: string;
  priority?: TaskPriority;
  dueDate?: string;
  status?: TaskStatus;
}

export type UpdateTaskPayload = Partial<CreateTaskPayload>;
