import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per Sprint 11's Peers & Collaboration Hub — a collaboration's Kanban board.
 * Referenced (not embedded in Collaboration), same reasoning as
 * `PortfolioMedia`/`JobApplication`: a project's task count isn't small and
 * bounded, and tasks need their own independent lifecycle (comments,
 * attachments, reassignment).
 */
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface ITask {
  collaborationId: Types.ObjectId;
  title: string;
  description: string | null;
  assignedMemberId: Types.ObjectId | null;
  createdBy: Types.ObjectId;
  priority: TaskPriority;
  dueDate: Date | null;
  status: TaskStatus;
  commentsCount: number;
  attachmentsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    collaborationId: { type: Schema.Types.ObjectId, ref: 'Collaboration', required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, maxlength: 3000, default: null },
    assignedMemberId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
    dueDate: { type: Date, default: null },
    status: { type: String, enum: ['todo', 'in_progress', 'review', 'completed'], default: 'todo' },
    commentsCount: { type: Number, default: 0, min: 0 },
    attachmentsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

taskSchema.index({ collaborationId: 1, status: 1 }); // Kanban board, grouped by column
taskSchema.index({ assignedMemberId: 1 }); // "my tasks" across collaborations

export type TaskDocument = HydratedDocument<ITask>;
export const TaskModel = model<ITask>('Task', taskSchema);
