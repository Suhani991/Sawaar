import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * One row per user action the Discovery/History features care about — a
 * search run ("Recently Searched") or an entity opened ("Recently Viewed").
 * Kept as one flexible collection rather than two, since the DB spec calls
 * for a single `SearchHistory` collection and the two concepts share the
 * same shape (who, what, when) — `type` discriminates which fields apply.
 */
export type SearchHistoryEntryType = 'search' | 'view';
export type SearchEntityType = 'designer' | 'recruiter' | 'portfolio' | 'job' | 'post' | 'collaboration';
export type SearchCategory = 'all' | 'designers' | 'portfolios' | 'jobs' | 'posts' | 'collaborations';

export interface ISearchHistory {
  userId: Types.ObjectId;
  type: SearchHistoryEntryType;
  /** Present for type='search' — the raw query text. */
  query: string | null;
  /** Present for type='search' — which scope it was run against. */
  category: SearchCategory | null;
  /** Present for type='view'. */
  entityType: SearchEntityType | null;
  entityId: Types.ObjectId | null;
  /** Present for type='search' — how many results it returned, for quick "no results" filtering in the recent-searches UI. */
  resultCount: number | null;
  createdAt: Date;
}

const searchHistorySchema = new Schema<ISearchHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['search', 'view'], required: true },
    query: { type: String, maxlength: 200, default: null },
    category: {
      type: String,
      enum: ['all', 'designers', 'portfolios', 'jobs', 'posts', 'collaborations'],
      default: null,
    },
    entityType: {
      type: String,
      enum: ['designer', 'recruiter', 'portfolio', 'job', 'post', 'collaboration'],
      default: null,
    },
    entityId: { type: Schema.Types.ObjectId, default: null },
    resultCount: { type: Number, default: null, min: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// "My recent activity" (either type) and "my recent searches"/"my recently viewed" (filtered by type) — both cursor-paginated on (createdAt, _id).
searchHistorySchema.index({ userId: 1, createdAt: -1, _id: -1 });
searchHistorySchema.index({ userId: 1, type: 1, createdAt: -1, _id: -1 });

export type SearchHistoryDocument = HydratedDocument<ISearchHistory>;
export const SearchHistoryModel = model<ISearchHistory>('SearchHistory', searchHistorySchema);
