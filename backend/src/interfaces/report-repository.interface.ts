import type { Types } from 'mongoose';
import type { ReportDocument, ReportReason, ReportTargetType } from '@models/report.model';

export interface CreateReportInput {
  reporterId: Types.ObjectId;
  targetType: ReportTargetType;
  targetId: Types.ObjectId;
  reason: ReportReason;
  details?: string;
}

export interface IReportRepository {
  create(input: CreateReportInput): Promise<ReportDocument>;
  /** Prevents the same user spamming reports on the same target. */
  existsByReporterAndTarget(
    reporterId: string,
    targetType: ReportTargetType,
    targetId: string,
  ): Promise<boolean>;
}
