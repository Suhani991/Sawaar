import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per Sprint 11. Referenced (own collection, own Cloudinary delete
 * lifecycle) rather than embedded — same "independent lifecycle" reasoning
 * as `PortfolioMedia` vs. `Post.media`. `type: 'raw'` covers non-image/video
 * reference files (PDFs, spec sheets) alongside images/videos, unlike
 * `PortfolioMedia` which is image/video only.
 */
export type AttachmentType = 'image' | 'video' | 'raw';

export interface ITaskAttachment {
  taskId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  type: AttachmentType;
  url: string;
  publicId: string;
  filename: string;
  bytes: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const taskAttachmentSchema = new Schema<ITaskAttachment>(
  {
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['image', 'video', 'raw'], required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    filename: { type: String, required: true, maxlength: 255 },
    bytes: { type: Number, default: null },
  },
  { timestamps: true },
);

taskAttachmentSchema.index({ taskId: 1, createdAt: -1 });

export type TaskAttachmentDocument = HydratedDocument<ITaskAttachment>;
export const TaskAttachmentModel = model<ITaskAttachment>('TaskAttachment', taskAttachmentSchema);
