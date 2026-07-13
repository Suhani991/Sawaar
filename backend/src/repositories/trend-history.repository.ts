import { TrendHistoryModel, type TrendHistoryDocument } from '@models/trend-history.model';
import type {
  AppendTrendHistoryInput,
  ITrendHistoryRepository,
} from '@interfaces/trend-history-repository.interface';

export class TrendHistoryRepository implements ITrendHistoryRepository {
  async append(input: AppendTrendHistoryInput): Promise<TrendHistoryDocument> {
    return TrendHistoryModel.create(input);
  }

  async listByOwner(ownerId: string, limit: number): Promise<TrendHistoryDocument[]> {
    // Newest first for the query, but the timeline graph reads oldest→newest,
    // so the service reverses. Keeping the index-aligned sort here.
    return TrendHistoryModel.find({ ownerId }).sort({ computedAt: -1 }).limit(limit);
  }
}

export const trendHistoryRepository = new TrendHistoryRepository();
