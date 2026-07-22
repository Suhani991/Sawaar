import { Schema, model, type HydratedDocument } from 'mongoose';
import type { SearchCategory } from '@models/search-history.model';

/**
 * A deduped counter table — one row per distinct `(query, category)` pair,
 * incremented on every search — not a raw event log. This keeps "Popular
 * Searches"/"Trending Keywords" an O(distinct queries) read regardless of
 * how many searches actually ran, the same reasoning `NotificationGroup`
 * uses to bound fan-out growth (see notification-group.model.ts).
 */
export interface ISearchAnalytics {
  /** Normalized (trimmed, lowercased) — the aggregation key. */
  query: string;
  category: SearchCategory;
  count: number;
  lastSearchedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const searchAnalyticsSchema = new Schema<ISearchAnalytics>(
  {
    query: { type: String, required: true, maxlength: 200 },
    category: {
      type: String,
      enum: ['all', 'designers', 'portfolios', 'jobs', 'posts', 'collaborations'],
      required: true,
    },
    count: { type: Number, default: 1, min: 1 },
    lastSearchedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// Idempotent upsert target for the atomic $inc.
searchAnalyticsSchema.index({ query: 1, category: 1 }, { unique: true });
// "Popular searches" (all-time, per category).
searchAnalyticsSchema.index({ category: 1, count: -1 });
// "Trending keywords" (recent window, per category).
searchAnalyticsSchema.index({ category: 1, lastSearchedAt: -1, count: -1 });

export type SearchAnalyticsDocument = HydratedDocument<ISearchAnalytics>;
export const SearchAnalyticsModel = model<ISearchAnalytics>('SearchAnalytics', searchAnalyticsSchema);
