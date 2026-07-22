import type { Types } from 'mongoose';
import type { AnalyticsSnapshotDocument, AnalyticsPeriod, AnalyticsSubjectType } from '@models/analytics-snapshot.model';

export interface UpsertSnapshotInput {
  subjectType: AnalyticsSubjectType;
  subjectId: Types.ObjectId | null;
  period: AnalyticsPeriod;
  periodStart: Date;
  metrics: Record<string, number>;
  computedAt: Date;
}

export interface IAnalyticsSnapshotRepository {
  upsert(input: UpsertSnapshotInput): Promise<AnalyticsSnapshotDocument>;
  findOne(
    subjectType: AnalyticsSubjectType,
    subjectId: string | null,
    period: AnalyticsPeriod,
    periodStart: Date,
  ): Promise<AnalyticsSnapshotDocument | null>;
  /** Most recent `count` buckets, newest first — callers reverse for chronological chart order. */
  listTrailing(
    subjectType: AnalyticsSubjectType,
    subjectId: string | null,
    period: AnalyticsPeriod,
    count: number,
  ): Promise<AnalyticsSnapshotDocument[]>;
}
