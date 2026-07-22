import { SearchAnalyticsModel, type SearchAnalyticsDocument } from '@models/search-analytics.model';
import type { SearchCategory } from '@models/search-history.model';
import type { ISearchAnalyticsRepository } from '@interfaces/search-analytics-repository.interface';
import { escapeRegex } from '@utils/text';

export class SearchAnalyticsRepository implements ISearchAnalyticsRepository {
  async recordQuery(query: string, category: SearchCategory): Promise<void> {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return;
    }
    await SearchAnalyticsModel.updateOne(
      { query: normalized, category },
      { $inc: { count: 1 }, $set: { lastSearchedAt: new Date() } },
      { upsert: true },
    );
  }

  async listPopular(category: SearchCategory | undefined, limit: number): Promise<SearchAnalyticsDocument[]> {
    const query: Record<string, unknown> = category ? { category } : {};
    return SearchAnalyticsModel.find(query).sort({ count: -1 }).limit(limit);
  }

  async listTrending(
    category: SearchCategory | undefined,
    sinceDate: Date,
    limit: number,
  ): Promise<SearchAnalyticsDocument[]> {
    const query: Record<string, unknown> = { lastSearchedAt: { $gte: sinceDate } };
    if (category) {
      query.category = category;
    }
    return SearchAnalyticsModel.find(query).sort({ count: -1, lastSearchedAt: -1 }).limit(limit);
  }

  async findByPrefix(prefix: string, limit: number): Promise<SearchAnalyticsDocument[]> {
    const pattern = new RegExp(`^${escapeRegex(prefix.trim().toLowerCase())}`, 'i');
    return SearchAnalyticsModel.find({ query: pattern }).sort({ count: -1 }).limit(limit);
  }
}

export const searchAnalyticsRepository = new SearchAnalyticsRepository();
