import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * TrendPulse's primary output — a portfolio-level (designer-level) trend
 * report, one current document per designer (upserted on each analysis run).
 *
 * Model reconciliation (see the Sprint 7 write-up): docs/BACKEND_SPEC.md § 1.18
 * originally modeled TrendScore per-project; the Sprint 7 brief centers the
 * analysis on the whole portfolio, so this record is portfolio-scoped
 * (`ownerId`). Each analysis run *also* refreshes every project's embedded
 * `PortfolioProject.latestTrendScore` snapshot, so TalentMatch (which reads
 * per-project scores) keeps working unchanged — no redesign.
 */
export type TrendDimensionKey = 'style' | 'color' | 'fabric' | 'season';

export interface ITrendElementInsight {
  label: string;
  /** Which StyleSense dimension this came from (style/color/garment/fabric/pattern/occasion). */
  dimension: string;
  /** The dataset trend weight this element matched (0-1), or 0 for a non-trending element. */
  trendWeight: number;
}

export interface ITrendScoreBreakdown {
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

export interface IDimensionAnalysis {
  /** 0-100 alignment for this single dimension. */
  score: number;
  summary: string;
  /** Trending elements the portfolio already has in this dimension. */
  trendingElements: string[];
  /** High-weight trends in this dimension the portfolio is missing. */
  missingElements: string[];
}

export interface IDistributionSlice {
  label: string;
  /** 0-100, share of the portfolio this element represents in its dimension. */
  percentage: number;
}

export interface ITrendScore {
  ownerId: Types.ObjectId;
  overallScore: number;
  deterministicScore: number;
  confidence: number;
  datasetVersion: string;
  datasetSeason: string;
  summary: string;
  breakdown: ITrendScoreBreakdown;
  /** "Most Trending Elements" — portfolio elements matching high-weight trends. */
  strengths: ITrendElementInsight[];
  /** "Least Trending Elements" — notable gaps vs the current dataset. */
  weaknesses: ITrendElementInsight[];
  recommendations: string[];
  dimensionAnalyses: Record<TrendDimensionKey, IDimensionAnalysis>;
  /** Portfolio composition for the visualization charts. */
  colorDistribution: IDistributionSlice[];
  categoryDistribution: IDistributionSlice[];
  fabricDistribution: IDistributionSlice[];
  seasonDistribution: IDistributionSlice[];
  projectsAnalyzed: number;
  provider: string;
  computedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const trendElementInsightSchema = new Schema<ITrendElementInsight>(
  {
    label: { type: String, required: true },
    dimension: { type: String, required: true },
    trendWeight: { type: Number, required: true, min: 0, max: 1 },
  },
  { _id: false },
);

const breakdownSchema = new Schema<ITrendScoreBreakdown>(
  {
    style: { type: Number, required: true },
    color: { type: Number, required: true },
    garmentType: { type: Number, required: true },
    fabric: { type: Number, required: true },
    pattern: { type: Number, required: true },
    season: { type: Number, required: true },
    occasion: { type: Number, required: true },
    diversity: { type: Number, required: true },
    consistency: { type: Number, required: true },
  },
  { _id: false },
);

const dimensionAnalysisSchema = new Schema<IDimensionAnalysis>(
  {
    score: { type: Number, required: true, min: 0, max: 100 },
    summary: { type: String, required: true },
    trendingElements: { type: [String], default: [] },
    missingElements: { type: [String], default: [] },
  },
  { _id: false },
);

const distributionSliceSchema = new Schema<IDistributionSlice>(
  {
    label: { type: String, required: true },
    percentage: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false },
);

const trendScoreSchema = new Schema<ITrendScore>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    overallScore: { type: Number, required: true, min: 0, max: 100 },
    deterministicScore: { type: Number, required: true, min: 0, max: 100 },
    confidence: { type: Number, required: true, min: 0, max: 100 },
    datasetVersion: { type: String, required: true },
    datasetSeason: { type: String, required: true },
    summary: { type: String, required: true, maxlength: 800 },
    breakdown: { type: breakdownSchema, required: true },
    strengths: { type: [trendElementInsightSchema], default: [] },
    weaknesses: { type: [trendElementInsightSchema], default: [] },
    recommendations: { type: [String], default: [] },
    dimensionAnalyses: {
      style: { type: dimensionAnalysisSchema, required: true },
      color: { type: dimensionAnalysisSchema, required: true },
      fabric: { type: dimensionAnalysisSchema, required: true },
      season: { type: dimensionAnalysisSchema, required: true },
    },
    colorDistribution: { type: [distributionSliceSchema], default: [] },
    categoryDistribution: { type: [distributionSliceSchema], default: [] },
    fabricDistribution: { type: [distributionSliceSchema], default: [] },
    seasonDistribution: { type: [distributionSliceSchema], default: [] },
    projectsAnalyzed: { type: Number, required: true, min: 0 },
    provider: { type: String, required: true, default: 'gemini' },
    computedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

trendScoreSchema.index({ overallScore: -1 });

export type TrendScoreDocument = HydratedDocument<ITrendScore>;
export const TrendScoreModel = model<ITrendScore>('TrendScore', trendScoreSchema);
