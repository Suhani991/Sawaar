import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * The domain-specific moderation record — "what was decided about this piece
 * of content/user, and why" — feeding the moderation queue UI. Every write
 * here also produces a generic `AdminAuditLog` row (see ModerationService),
 * so the security trail never depends on this collection alone; this one
 * exists for the richer per-entity moderation history and its optional link
 * back to the `Report` that triggered it.
 */
export type ModerationActionType = 'hide' | 'remove' | 'restore' | 'suspend_user' | 'dismiss';
export type ModerationTargetType = 'post' | 'comment' | 'portfolioProject' | 'collaboration' | 'user' | 'job';

export interface IModerationAction {
  moderatorId: Types.ObjectId;
  targetType: ModerationTargetType;
  targetId: Types.ObjectId;
  action: ModerationActionType;
  /** The report that prompted this action, if any — a moderator can also act without a prior report. */
  reportId: Types.ObjectId | null;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const moderationActionSchema = new Schema<IModerationAction>(
  {
    moderatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: {
      type: String,
      enum: ['post', 'comment', 'portfolioProject', 'collaboration', 'user', 'job'],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true },
    action: { type: String, enum: ['hide', 'remove', 'restore', 'suspend_user', 'dismiss'], required: true },
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', default: null },
    note: { type: String, maxlength: 1000, default: null },
  },
  { timestamps: true },
);

moderationActionSchema.index({ targetType: 1, targetId: 1, createdAt: -1 }); // "moderation history for this entity"
moderationActionSchema.index({ reportId: 1 }); // "what action resolved this report"

export type ModerationActionDocument = HydratedDocument<IModerationAction>;
export const ModerationActionModel = model<IModerationAction>('ModerationAction', moderationActionSchema);
