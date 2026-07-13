import type { ITrendDimensions, TrendDatasetDocument } from '@models/trend-dataset.model';

export interface CreateTrendDatasetInput {
  version: string;
  season: string;
  currentSeasons: string[];
  dimensions: ITrendDimensions;
  isActive: boolean;
}

export interface ITrendDatasetRepository {
  findByVersion(version: string): Promise<TrendDatasetDocument | null>;
  findActive(): Promise<TrendDatasetDocument | null>;
  create(input: CreateTrendDatasetInput): Promise<TrendDatasetDocument>;
  countAll(): Promise<number>;
}
