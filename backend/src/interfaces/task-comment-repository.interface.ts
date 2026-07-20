import type { Types } from 'mongoose';
import type { TaskCommentDocument } from '@models/task-comment.model';

export interface CreateTaskCommentInput {
  taskId: Types.ObjectId;
  authorId: Types.ObjectId;
  text: string;
}

export interface ITaskCommentRepository {
  create(input: CreateTaskCommentInput): Promise<TaskCommentDocument>;
  findById(id: string): Promise<TaskCommentDocument | null>;
  deleteById(id: string): Promise<void>;
  /** A task's full comment thread, oldest-first — capped, a single task's discussion is naturally small. */
  listByTask(taskId: string): Promise<TaskCommentDocument[]>;
}
