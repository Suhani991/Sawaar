import type { Types } from 'mongoose';
import type {
  IDimensionAnalysis,
  IDistributionSlice,
  ITrendElementInsight,
  ITrendScoreBreakdown,
  TrendDimensionKey,
  TrendScoreDocument,
} from '@models/trend-score.model';

export interface UpsertTrendScoreInput {
  ownerId: Types.ObjectId;
  overallScore: number;
  deterministicScore: number;
  confidence: number;
  datasetVersion: string;
  datasetSeason: string;
  summary: string;
  breakdown: ITrendScoreBreakdown;
  strengths: ITrendElementInsight[];
  weaknesses: ITrendElementInsight[];
  recommendations: string[];
  dimensionAnalyses: Record<TrendDimensionKey, IDimensionAnalysis>;
  colorDistribution: IDistributionSlice[];
  categoryDistribution: IDistributionSlice[];
  fabricDistribution: IDistributionSlice[];
  seasonDistribution: IDistributionSlice[];
  projectsAnalyzed: number;
  provider: string;
  computedAt: Date;
}

export interface ITrendScoreRepository {
  upsertByOwner(input: UpsertTrendScoreInput): Promise<TrendScoreDocument>;
  findByOwner(ownerId: string): Promise<TrendScoreDocument | null>;
  /** Sprint 16 (Admin Panel/AI Monitoring) — TrendPulse volume: designers with a computed score. */
  countAll(): Promise<number>;
}
