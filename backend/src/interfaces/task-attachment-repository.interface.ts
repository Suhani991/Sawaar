import type { Types } from 'mongoose';
import type { AttachmentType, TaskAttachmentDocument } from '@models/task-attachment.model';

export interface CreateTaskAttachmentInput {
  taskId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  type: AttachmentType;
  url: string;
  publicId: string;
  filename: string;
  bytes?: number;
}

export interface ITaskAttachmentRepository {
  create(input: CreateTaskAttachmentInput): Promise<TaskAttachmentDocument>;
  findById(id: string): Promise<TaskAttachmentDocument | null>;
  deleteById(id: string): Promise<void>;
  listByTask(taskId: string): Promise<TaskAttachmentDocument[]>;
}
