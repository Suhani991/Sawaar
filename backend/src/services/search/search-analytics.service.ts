import type { ISearchAnalyticsRepository } from '@interfaces/search-analytics-repository.interface';
import { searchAnalyticsRepository } from '@repositories/search-analytics.repository';
import type { SearchAnalyticsDocument } from '@models/search-analytics.model';
import type { SearchCategory } from '@models/search-history.model';
import { TtlCache } from '@utils/ttl-cache';
import { logger } from '@utils/logger';

const POPULAR_CACHE_TTL_MS = 5 * 60 * 1000;
const TRENDING_WINDOW_DAYS = 7;

export interface KeywordDto {
  query: string;
  count: number;
}

function toKeywordDto(doc: SearchAnalyticsDocument): KeywordDto {
  return { query: doc.query, count: doc.count };
}

/**
 * Records every search as a deduped counter bump (never a per-event insert —
 * see search-analytics.model.ts) and serves "Popular Searches"/"Trending
 * Keywords" off a small TTL cache, since these are read far more often than
 * the underlying counts meaningfully change.
 */
export class SearchAnalyticsService {
  private readonly popularCache = new TtlCache<KeywordDto[]>(POPULAR_CACHE_TTL_MS);

  constructor(private readonly analyticsRepo: ISearchAnalyticsRepository = searchAnalyticsRepository) {}

  /** Fire-and-forget from the caller's perspective — a broken analytics write must never fail the search itself. */
  recordQuery(query: string, category: SearchCategory): void {
    if (!query.trim()) {
      return;
    }
    void this.analyticsRepo.recordQuery(query, category).catch((err: unknown) => {
      logger.error('SearchAnalyticsService.recordQuery failed', { query, category, error: (err as Error).message });
    });
  }

  async getPopular(category: SearchCategory | undefined, limit: number): Promise<KeywordDto[]> {
    const cacheKey = `popular:${category ?? 'all'}:${limit}`;
    return this.popularCache.getOrCompute(cacheKey, async () => {
      const rows = await this.analyticsRepo.listPopular(category, limit);
      return rows.map(toKeywordDto);
    });
  }

  async getTrending(category: SearchCategory | undefined, limit: number): Promise<KeywordDto[]> {
    const cacheKey = `trending:${category ?? 'all'}:${limit}`;
    return this.popularCache.getOrCompute(cacheKey, async () => {
      const since = new Date(Date.now() - TRENDING_WINDOW_DAYS * 24 * 60 * 60 * 1000);
      const rows = await this.analyticsRepo.listTrending(category, since, limit);
      return rows.map(toKeywordDto);
    });
  }

  async suggestByPrefix(prefix: string, limit: number): Promise<KeywordDto[]> {
    if (!prefix.trim()) {
      return [];
    }
    const rows = await this.analyticsRepo.findByPrefix(prefix, limit);
    return rows.map(toKeywordDto);
  }
}

export const searchAnalyticsService = new SearchAnalyticsService();
