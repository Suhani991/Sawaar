import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per Sprint 11. Kept as its own small collection rather than reusing the
 * Community Feed's generic polymorphic `Comment` model (§Sprint 9) — Task
 * comments are simple (no likes/replies/mentions) and this avoids reaching
 * into an unrelated module's shared service for a superficial similarity.
 */
export interface ITaskComment {
  taskId: Types.ObjectId;
  authorId: Types.ObjectId;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

const taskCommentSchema = new Schema<ITaskComment>(
  {
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

taskCommentSchema.index({ taskId: 1, createdAt: 1 }); // a task's comment thread, oldest-first

export type TaskCommentDocument = HydratedDocument<ITaskComment>;
export const TaskCommentModel = model<ITaskComment>('TaskComment', taskCommentSchema);
