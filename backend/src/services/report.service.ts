import { Types } from 'mongoose';
import type { ReportDocument, ReportReason, ReportStatus, ReportTargetType } from '@models/report.model';
import type { IReportRepository } from '@interfaces/report-repository.interface';
import { reportRepository } from '@repositories/report.repository';
import { ApiError } from '@utils/ApiError';

export interface ReportDto {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  createdAt: Date;
}

function toReportDto(report: ReportDocument): ReportDto {
  return {
    id: report.id as string,
    reporterId: report.reporterId.toString(),
    targetType: report.targetType,
    targetId: report.targetId.toString(),
    reason: report.reason,
    details: report.details,
    status: report.status,
    createdAt: report.createdAt,
  };
}

export interface CreateReportDto {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details?: string;
}

/**
 * Create-only per docs/BACKEND_SPEC.md § 1.16 — the "Report Post" engagement
 * action. The admin resolution queue (reviewing/dismissing reports) is out
 * of scope for this sprint, same documented-gap pattern as the recruiter
 * feedback queue in Epic 9.
 */
export class ReportService {
  constructor(private readonly reportRepo: IReportRepository = reportRepository) {}

  async createReport(reporterId: string, dto: CreateReportDto): Promise<ReportDto> {
    const alreadyReported = await this.reportRepo.existsByReporterAndTarget(
      reporterId,
      dto.targetType,
      dto.targetId,
    );
    if (alreadyReported) {
      throw ApiError.conflict('You have already reported this');
    }

    const report = await this.reportRepo.create({
      reporterId: new Types.ObjectId(reporterId),
      targetType: dto.targetType,
      targetId: new Types.ObjectId(dto.targetId),
      reason: dto.reason,
      details: dto.details,
    });

    return toReportDto(report);
  }
}

export const reportService = new ReportService();
