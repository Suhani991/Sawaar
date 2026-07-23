import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { MODERATION_STATUS_VALUES, type ModerationStatus } from '@models/moderation-status';

/**
 * Per docs/BACKEND_SPEC.md § 1.6 — polymorphic (Post or PortfolioProject),
 * referenced (never embedded — comments are unbounded, paginated
 * independently). `parentCommentId` gives one-level reply threading, exactly
 * the scope the spec calls out ("can defer" — this sprint takes it up).
 *
 * `mentionedUserIds` and `likesCount`/`isEdited` are additive: the sprint
 * explicitly asks for comment mentions and comment likes, which the original
 * table didn't enumerate — same "additive, not a redesign" precedent as
 * Profile.phone/softwareSkills in Epic 2.
 */
export type CommentTargetType = 'post' | 'portfolioProject';

export interface IComment {
  authorId: Types.ObjectId;
  targetType: CommentTargetType;
  targetId: Types.ObjectId;
  text: string;
  parentCommentId: Types.ObjectId | null;
  mentionedUserIds: Types.ObjectId[];
  likesCount: number;
  repliesCount: number;
  isEdited: boolean;
  /** Sprint 16 (Admin Panel) — moderation state; see models/moderation-status.ts. */
  moderationStatus: ModerationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: ['post', 'portfolioProject'], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    parentCommentId: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
    mentionedUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    likesCount: { type: Number, default: 0, min: 0 },
    repliesCount: { type: Number, default: 0, min: 0 },
    isEdited: { type: Boolean, default: false },
    moderationStatus: { type: String, enum: MODERATION_STATUS_VALUES, default: 'visible' },
  },
  { timestamps: true },
);

// The actual query: "top-level comments on this target, cursor-paginated newest-first".
commentSchema.index({ targetType: 1, targetId: 1, parentCommentId: 1, createdAt: -1 });
commentSchema.index({ parentCommentId: 1, createdAt: 1 }); // replies to one comment, oldest-first
commentSchema.index({ authorId: 1 });

export type CommentDocument = HydratedDocument<IComment>;
export const CommentModel = model<IComment>('Comment', commentSchema);
