import { Schema, model, type HydratedDocument } from 'mongoose';

/**
 * A new collection this sprint explicitly asks for (not in docs/BACKEND_SPEC.md's
 * original schema). Posts store `hashtags: string[]` inline (same shape as
 * PortfolioProject.tags) for the multikey filter query; this collection exists
 * ONLY to answer "how many posts use #minimalism" and "what's trending right
 * now" without scanning every post — a denormalized counter maintained by
 * PostService on create/delete, exactly like every other counter in this schema.
 */
export interface IHashtag {
  /** Normalized (lowercase, no #) — the natural key. */
  tag: string;
  postsCount: number;
  lastUsedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const hashtagSchema = new Schema<IHashtag>(
  {
    tag: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 50 },
    postsCount: { type: Number, default: 0, min: 0 },
    lastUsedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// "trending tags" — most-used, recently-used first.
hashtagSchema.index({ postsCount: -1 });
hashtagSchema.index({ lastUsedAt: -1 });

export type HashtagDocument = HydratedDocument<IHashtag>;
export const HashtagModel = model<IHashtag>('Hashtag', hashtagSchema);
