import { TaskAttachmentModel, type TaskAttachmentDocument } from '@models/task-attachment.model';
import type {
  CreateTaskAttachmentInput,
  ITaskAttachmentRepository,
} from '@interfaces/task-attachment-repository.interface';

const MAX_ATTACHMENTS_PER_TASK = 200;

export class TaskAttachmentRepository implements ITaskAttachmentRepository {
  async create(input: CreateTaskAttachmentInput): Promise<TaskAttachmentDocument> {
    return TaskAttachmentModel.create(input);
  }

  async findById(id: string): Promise<TaskAttachmentDocument | null> {
    return TaskAttachmentModel.findById(id);
  }

  async deleteById(id: string): Promise<void> {
    await TaskAttachmentModel.deleteOne({ _id: id });
  }

  async listByTask(taskId: string): Promise<TaskAttachmentDocument[]> {
    return TaskAttachmentModel.find({ taskId }).sort({ createdAt: -1 }).limit(MAX_ATTACHMENTS_PER_TASK);
  }
}

export const taskAttachmentRepository = new TaskAttachmentRepository();
