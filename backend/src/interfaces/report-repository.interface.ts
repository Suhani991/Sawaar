import type { Types } from 'mongoose';
import type { ReportDocument, ReportReason, ReportStatus, ReportTargetType } from '@models/report.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreateReportInput {
  reporterId: Types.ObjectId;
  targetType: ReportTargetType;
  targetId: Types.ObjectId;
  reason: ReportReason;
  details?: string;
}

/** Sprint 16 (Admin Panel) — the Report Management queue's filter set. */
export interface ReportFilters {
  status?: ReportStatus;
  targetType?: ReportTargetType;
}

export interface IReportRepository {
  create(input: CreateReportInput): Promise<ReportDocument>;
  /** Prevents the same user spamming reports on the same target. */
  existsByReporterAndTarget(
    reporterId: string,
    targetType: ReportTargetType,
    targetId: string,
  ): Promise<boolean>;
  findById(id: string): Promise<ReportDocument | null>;
  /** The admin queue, oldest-open-first by default (see report.model.ts's own index). */
  list(filters: ReportFilters, cursor: CursorPayload | null, fetchLimit: number): Promise<ReportDocument[]>;
  setStatus(
    id: string,
    status: Exclude<ReportStatus, 'open'>,
    resolvedBy: string,
    resolutionNote: string | null,
  ): Promise<ReportDocument | null>;
  /** Dashboard/queue-badge KPI: open report count, optionally by target type. */
  countByStatus(status: ReportStatus): Promise<number>;
}
