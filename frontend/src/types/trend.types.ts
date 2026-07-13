export type TrendBand = 'strong' | 'moderate' | 'emerging';
export type TrendDimensionKey = 'style' | 'color' | 'fabric' | 'season';

export interface TrendScoreBreakdown {
  style: number;
  color: number;
  garmentType: number;
  fabric: number;
  pattern: number;
  season: number;
  occasion: number;
  diversity: number;
  consistency: number;
}

export interface TrendElementInsight {
  label: string;
  dimension: string;
  trendWeight: number;
}

export interface DimensionAnalysis {
  score: number;
  summary: string;
  trendingElements: string[];
  missingElements: string[];
}

export interface DistributionSlice {
  label: string;
  percentage: number;
}

export interface TrendReport {
  id: string;
  ownerId: string;
  overallScore: number;
  deterministicScore: number;
  confidence: number;
  band: TrendBand;
  datasetVersion: string;
  datasetSeason: string;
  summary: string;
  breakdown: TrendScoreBreakdown;
  strengths: TrendElementInsight[];
  weaknesses: TrendElementInsight[];
  recommendations: string[];
  dimensionAnalyses: Record<TrendDimensionKey, DimensionAnalysis>;
  colorDistribution: DistributionSlice[];
  categoryDistribution: DistributionSlice[];
  fabricDistribution: DistributionSlice[];
  seasonDistribution: DistributionSlice[];
  projectsAnalyzed: number;
  computedAt: string;
}

export interface TrendHistoryPoint {
  overallScore: number;
  confidence: number;
  datasetVersion: string;
  projectsAnalyzed: number;
  computedAt: string;
}

export interface AnalyzeTrendResult {
  report: TrendReport;
  skipped: boolean;
}

export interface TrendElement {
  label: string;
  weight: number;
}

export interface LatestTrends {
  version: string;
  season: string;
  currentSeasons: string[];
  dimensions: {
    styles: TrendElement[];
    colors: TrendElement[];
    garmentTypes: TrendElement[];
    fabrics: TrendElement[];
    patterns: TrendElement[];
    occasions: TrendElement[];
  };
}
