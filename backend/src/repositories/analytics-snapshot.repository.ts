import { AnalyticsSnapshotModel, type AnalyticsSnapshotDocument, type AnalyticsPeriod, type AnalyticsSubjectType } from '@models/analytics-snapshot.model';
import type { IAnalyticsSnapshotRepository, UpsertSnapshotInput } from '@interfaces/analytics-snapshot-repository.interface';

export class AnalyticsSnapshotRepository implements IAnalyticsSnapshotRepository {
  async upsert(input: UpsertSnapshotInput): Promise<AnalyticsSnapshotDocument> {
    const updated = await AnalyticsSnapshotModel.findOneAndUpdate(
      {
        subjectType: input.subjectType,
        subjectId: input.subjectId,
        period: input.period,
        periodStart: input.periodStart,
      },
      { $set: { metrics: input.metrics, computedAt: input.computedAt } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (!updated) {
      throw new Error('Upsert unexpectedly returned no document');
    }
    return updated;
  }

  async findOne(
    subjectType: AnalyticsSubjectType,
    subjectId: string | null,
    period: AnalyticsPeriod,
    periodStart: Date,
  ): Promise<AnalyticsSnapshotDocument | null> {
    return AnalyticsSnapshotModel.findOne({ subjectType, subjectId, period, periodStart });
  }

  async listTrailing(
    subjectType: AnalyticsSubjectType,
    subjectId: string | null,
    period: AnalyticsPeriod,
    count: number,
  ): Promise<AnalyticsSnapshotDocument[]> {
    return AnalyticsSnapshotModel.find({ subjectType, subjectId, period })
      .sort({ periodStart: -1 })
      .limit(count);
  }
}

export const analyticsSnapshotRepository = new AnalyticsSnapshotRepository();
