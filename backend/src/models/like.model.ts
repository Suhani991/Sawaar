import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per docs/BACKEND_SPEC.md § 1.7 — polymorphic: one collection serves likes on
 * both Post and PortfolioProject (and, additively this sprint, Comment — a
 * natural extension of the same polymorphic shape rather than a new collection).
 */
export type LikeTargetType = 'post' | 'portfolioProject' | 'comment';

export interface ILike {
  userId: Types.ObjectId;
  targetType: LikeTargetType;
  targetId: Types.ObjectId;
  createdAt: Date;
}

const likeSchema = new Schema<ILike>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: ['post', 'portfolioProject', 'comment'], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// The load-bearing index: prevents duplicate likes AND makes "did I like this"
// an index-only lookup — the toggle check on every post render.
likeSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
likeSchema.index({ targetType: 1, targetId: 1 }); // listing likers

export type LikeDocument = HydratedDocument<ILike>;
export const LikeModel = model<ILike>('Like', likeSchema);
