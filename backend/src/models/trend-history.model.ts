import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Append-only time series of a designer's portfolio trend scores — one lean
 * document per analysis run. Powers the Trend Timeline graph on the dashboard.
 *
 * Deliberately separate from TrendScore (which holds only the *current* rich
 * report, upserted): history rows are small and never rewritten, so the graph
 * query stays cheap and the current-report read never drags along the full
 * history. Same "current snapshot vs referenced history" split used across the
 * schema (e.g. PortfolioProject.latestTrendScore vs this).
 */
export interface ITrendHistory {
  ownerId: Types.ObjectId;
  overallScore: number;
  confidence: number;
  datasetVersion: string;
  projectsAnalyzed: number;
  computedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const trendHistorySchema = new Schema<ITrendHistory>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    overallScore: { type: Number, required: true, min: 0, max: 100 },
    confidence: { type: Number, required: true, min: 0, max: 100 },
    datasetVersion: { type: String, required: true },
    projectsAnalyzed: { type: Number, required: true, min: 0 },
    computedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

trendHistorySchema.index({ ownerId: 1, computedAt: -1 });

export type TrendHistoryDocument = HydratedDocument<ITrendHistory>;
export const TrendHistoryModel = model<ITrendHistory>('TrendHistory', trendHistorySchema);
