import { ReportModel, type ReportDocument, type ReportStatus } from '@models/report.model';
import type { ReportTargetType } from '@models/report.model';
import type {
  CreateReportInput,
  IReportRepository,
  ReportFilters,
} from '@interfaces/report-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

export class ReportRepository implements IReportRepository {
  async create(input: CreateReportInput): Promise<ReportDocument> {
    return ReportModel.create(input);
  }

  async existsByReporterAndTarget(
    reporterId: string,
    targetType: ReportTargetType,
    targetId: string,
  ): Promise<boolean> {
    const doc = await ReportModel.exists({ reporterId, targetType, targetId });
    return doc !== null;
  }

  async findById(id: string): Promise<ReportDocument | null> {
    return ReportModel.findById(id);
  }

  async list(filters: ReportFilters, cursor: CursorPayload | null, fetchLimit: number): Promise<ReportDocument[]> {
    const query: Record<string, unknown> = { ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)) };
    if (filters.status) {
      query.status = filters.status;
    }
    if (filters.targetType) {
      query.targetType = filters.targetType;
    }
    return ReportModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async setStatus(
    id: string,
    status: Exclude<ReportStatus, 'open'>,
    resolvedBy: string,
    resolutionNote: string | null,
  ): Promise<ReportDocument | null> {
    return ReportModel.findByIdAndUpdate(
      id,
      { $set: { status, resolvedBy, resolutionNote } },
      { new: true },
    );
  }

  async countByStatus(status: ReportStatus): Promise<number> {
    return ReportModel.countDocuments({ status });
  }
}

export const reportRepository = new ReportRepository();
