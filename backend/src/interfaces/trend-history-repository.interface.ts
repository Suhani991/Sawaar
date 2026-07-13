import type { Types } from 'mongoose';
import type { TrendHistoryDocument } from '@models/trend-history.model';

export interface AppendTrendHistoryInput {
  ownerId: Types.ObjectId;
  overallScore: number;
  confidence: number;
  datasetVersion: string;
  projectsAnalyzed: number;
  computedAt: Date;
}

export interface ITrendHistoryRepository {
  append(input: AppendTrendHistoryInput): Promise<TrendHistoryDocument>;
  listByOwner(ownerId: string, limit: number): Promise<TrendHistoryDocument[]>;
}
