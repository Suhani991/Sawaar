import type { Types } from 'mongoose';
import type { TaskDocument, TaskPriority, TaskStatus } from '@models/task.model';

export interface CreateTaskInput {
  collaborationId: Types.ObjectId;
  title: string;
  description?: string;
  assignedMemberId?: Types.ObjectId;
  createdBy: Types.ObjectId;
  priority?: TaskPriority;
  dueDate?: Date;
  status?: TaskStatus;
}

export type UpdateTaskInput = Partial<Omit<CreateTaskInput, 'collaborationId' | 'createdBy'>>;

export type TaskCountField = 'commentsCount' | 'attachmentsCount';

export interface ITaskRepository {
  create(input: CreateTaskInput): Promise<TaskDocument>;
  findById(id: string): Promise<TaskDocument | null>;
  updateById(id: string, input: UpdateTaskInput): Promise<TaskDocument | null>;
  deleteById(id: string): Promise<void>;
  setStatus(id: string, status: TaskStatus): Promise<TaskDocument | null>;
  incrementCount(id: string, field: TaskCountField, delta: number): Promise<void>;
  /** Every task on a collaboration's board — capped, a Kanban board needs the whole set at once. */
  listByCollaboration(collaborationId: string): Promise<TaskDocument[]>;
}
