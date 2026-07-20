import { TaskCommentModel, type TaskCommentDocument } from '@models/task-comment.model';
import type {
  CreateTaskCommentInput,
  ITaskCommentRepository,
} from '@interfaces/task-comment-repository.interface';

const MAX_COMMENTS_PER_TASK = 500;

export class TaskCommentRepository implements ITaskCommentRepository {
  async create(input: CreateTaskCommentInput): Promise<TaskCommentDocument> {
    return TaskCommentModel.create(input);
  }

  async findById(id: string): Promise<TaskCommentDocument | null> {
    return TaskCommentModel.findById(id);
  }

  async deleteById(id: string): Promise<void> {
    await TaskCommentModel.deleteOne({ _id: id });
  }

  async listByTask(taskId: string): Promise<TaskCommentDocument[]> {
    return TaskCommentModel.find({ taskId }).sort({ createdAt: 1 }).limit(MAX_COMMENTS_PER_TASK);
  }
}

export const taskCommentRepository = new TaskCommentRepository();
