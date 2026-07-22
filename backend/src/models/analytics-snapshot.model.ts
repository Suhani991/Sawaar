import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * The time-series backbone of the Analytics platform — one document per
 * `(subjectType, subjectId, period, periodStart)`. Powers "Weekly Activity"/
 * "Monthly Activity" charts and period-over-period comparisons (the data
 * `InsightGeneratorService` diffs to produce "increased by 18% this month").
 *
 * Deliberately a flexible `metrics` bag rather than a fixed column set: a
 * designer snapshot and a recruiter snapshot track different things, and a
 * platform-wide snapshot tracks yet another — one schema, three shapes,
 * same collection, same freshness-check/refresh code path (see
 * MetricsAggregatorService), instead of three near-identical collections.
 */
export type AnalyticsSubjectType = 'designer' | 'recruiter' | 'platform';
export type AnalyticsPeriod = 'day' | 'week' | 'month';

export interface IAnalyticsSnapshot {
  subjectType: AnalyticsSubjectType;
  /** Null only for subjectType: 'platform' — there is exactly one platform-wide subject. */
  subjectId: Types.ObjectId | null;
  period: AnalyticsPeriod;
  /** The bucket's start instant (start of day/week/month, UTC) — the natural sort/lookup key. */
  periodStart: Date;
  metrics: Record<string, number>;
  computedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const analyticsSnapshotSchema = new Schema<IAnalyticsSnapshot>(
  {
    subjectType: { type: String, enum: ['designer', 'recruiter', 'platform'], required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    period: { type: String, enum: ['day', 'week', 'month'], required: true },
    periodStart: { type: Date, required: true },
    metrics: { type: Schema.Types.Mixed, default: {} },
    computedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// Idempotent upsert target for the freshness-checked refresh, and the lookup for "trailing N buckets."
analyticsSnapshotSchema.index(
  { subjectType: 1, subjectId: 1, period: 1, periodStart: -1 },
  { unique: true },
);

export type AnalyticsSnapshotDocument = HydratedDocument<IAnalyticsSnapshot>;
export const AnalyticsSnapshotModel = model<IAnalyticsSnapshot>('AnalyticsSnapshot', analyticsSnapshotSchema);
