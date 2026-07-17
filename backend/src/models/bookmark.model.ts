import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/** Per docs/BACKEND_SPEC.md § 1.8 — same polymorphic shape as Like, extended to `job`. */
export type BookmarkTargetType = 'post' | 'portfolioProject' | 'job';

export interface IBookmark {
  userId: Types.ObjectId;
  targetType: BookmarkTargetType;
  targetId: Types.ObjectId;
  createdAt: Date;
}

const bookmarkSchema = new Schema<IBookmark>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: ['post', 'portfolioProject', 'job'], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

bookmarkSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
bookmarkSchema.index({ userId: 1, createdAt: -1 }); // "my bookmarks" listing

export type BookmarkDocument = HydratedDocument<IBookmark>;
export const BookmarkModel = model<IBookmark>('Bookmark', bookmarkSchema);
