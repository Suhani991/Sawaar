import { TaskModel, type TaskDocument, type TaskStatus } from '@models/task.model';
import type {
  CreateTaskInput,
  ITaskRepository,
  TaskCountField,
  UpdateTaskInput,
} from '@interfaces/task-repository.interface';

const MAX_TASKS_PER_BOARD = 1000;

export class TaskRepository implements ITaskRepository {
  async create(input: CreateTaskInput): Promise<TaskDocument> {
    return TaskModel.create(input);
  }

  async findById(id: string): Promise<TaskDocument | null> {
    return TaskModel.findById(id);
  }

  async updateById(id: string, input: UpdateTaskInput): Promise<TaskDocument | null> {
    return TaskModel.findByIdAndUpdate(id, { $set: input }, { new: true });
  }

  async deleteById(id: string): Promise<void> {
    await TaskModel.deleteOne({ _id: id });
  }

  async setStatus(id: string, status: TaskStatus): Promise<TaskDocument | null> {
    return TaskModel.findByIdAndUpdate(id, { $set: { status } }, { new: true });
  }

  async incrementCount(id: string, field: TaskCountField, delta: number): Promise<void> {
    await TaskModel.updateOne({ _id: id }, { $inc: { [field]: delta } });
  }

  async listByCollaboration(collaborationId: string): Promise<TaskDocument[]> {
    return TaskModel.find({ collaborationId }).sort({ createdAt: 1 }).limit(MAX_TASKS_PER_BOARD);
  }
}

export const taskRepository = new TaskRepository();
