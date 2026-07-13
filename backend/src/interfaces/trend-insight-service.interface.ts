import type { ScoreBreakdown } from '@services/trendpulse/scoring';

/**
 * Structured input handed to TrendPulse's AI insight layer — the deterministic
 * score, its factor breakdown, and the matched/missing trend elements, never
 * raw portfolio documents. The AI's job is prose + a bounded adjustment, not
 * re-deriving the score.
 */
export interface TrendInsightInput {
  datasetVersion: string;
  datasetSeason: string;
  deterministicScore: number;
  breakdown: ScoreBreakdown;
  /** Portfolio elements that match current trends ("label (dimension, weight)"). */
  trendingElements: string[];
  /** Portfolio elements present but not currently trending. */
  offTrendElements: string[];
  /** High-weight trends the portfolio lacks entirely. */
  missingTrends: string[];
  projectCount: number;
  imageCount: number;
}

export interface TrendDimensionSummaries {
  style: string;
  color: string;
  fabric: string;
  season: string;
}

export interface TrendInsightResult {
  /** The AI's suggested score — the caller clamps it to deterministicScore ± a bounded delta. */
  adjustedScore: number;
  confidence: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  dimensionSummaries: TrendDimensionSummaries;
}

/**
 * Abstraction over whichever text model writes the trend narrative — mirrors
 * IVisionService (StyleSense) and IExplanationService (TalentMatch), so
 * TrendPulseService is unit-testable without AI credentials and the provider
 * can be swapped by writing one new class.
 */
export interface ITrendInsightService {
  generateInsight(input: TrendInsightInput): Promise<TrendInsightResult>;
}
