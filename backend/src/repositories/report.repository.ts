import { ReportModel, type ReportDocument } from '@models/report.model';
import type { ReportTargetType } from '@models/report.model';
import type { CreateReportInput, IReportRepository } from '@interfaces/report-repository.interface';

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
}

export const reportRepository = new ReportRepository();
