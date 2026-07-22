import type { SearchAnalyticsDocument } from '@models/search-analytics.model';
import type { SearchCategory } from '@models/search-history.model';

export interface ISearchAnalyticsRepository {
  /** Atomic upsert-and-bump — creates the counter row on first search, increments it on repeats. */
  recordQuery(query: string, category: SearchCategory): Promise<void>;
  /** All-time most-searched terms, optionally scoped to one category. */
  listPopular(category: SearchCategory | undefined, limit: number): Promise<SearchAnalyticsDocument[]>;
  /** Most-searched terms within a recent window — "trending," not "all-time popular." */
  listTrending(category: SearchCategory | undefined, sinceDate: Date, limit: number): Promise<SearchAnalyticsDocument[]>;
  /** Prefix match for autocomplete's "popular searches starting with..." branch. */
  findByPrefix(prefix: string, limit: number): Promise<SearchAnalyticsDocument[]>;
}
