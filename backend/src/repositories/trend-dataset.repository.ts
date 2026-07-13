import { TrendDatasetModel, type TrendDatasetDocument } from '@models/trend-dataset.model';
import type {
  CreateTrendDatasetInput,
  ITrendDatasetRepository,
} from '@interfaces/trend-dataset-repository.interface';

export class TrendDatasetRepository implements ITrendDatasetRepository {
  async findByVersion(version: string): Promise<TrendDatasetDocument | null> {
    return TrendDatasetModel.findOne({ version });
  }

  async findActive(): Promise<TrendDatasetDocument | null> {
    return TrendDatasetModel.findOne({ isActive: true });
  }

  async create(input: CreateTrendDatasetInput): Promise<TrendDatasetDocument> {
    return TrendDatasetModel.create(input);
  }

  async countAll(): Promise<number> {
    return TrendDatasetModel.countDocuments();
  }
}

export const trendDatasetRepository = new TrendDatasetRepository();
