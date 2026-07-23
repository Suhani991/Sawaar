import { TrendScoreModel, type TrendScoreDocument } from '@models/trend-score.model';
import type {
  ITrendScoreRepository,
  UpsertTrendScoreInput,
} from '@interfaces/trend-score-repository.interface';

export class TrendScoreRepository implements ITrendScoreRepository {
  async upsertByOwner(input: UpsertTrendScoreInput): Promise<TrendScoreDocument> {
    const updated = await TrendScoreModel.findOneAndUpdate(
      { ownerId: input.ownerId },
      { $set: input },
      { new: true, upsert: true },
    );
    // findOneAndUpdate with upsert always returns a document; the null branch
    // is unreachable but TypeScript's return type doesn't know that.
    if (!updated) {
      throw new Error('Trend score upsert unexpectedly returned no document');
    }
    return updated;
  }

  async findByOwner(ownerId: string): Promise<TrendScoreDocument | null> {
    return TrendScoreModel.findOne({ ownerId });
  }

  async countAll(): Promise<number> {
    return TrendScoreModel.countDocuments({});
  }
}

export const trendScoreRepository = new TrendScoreRepository();
