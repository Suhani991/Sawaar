import { Types } from 'mongoose';
import type { ReportDocument, ReportReason, ReportStatus, ReportTargetType } from '@models/report.model';
import type { IReportRepository, ReportFilters } from '@interfaces/report-repository.interface';
import { reportRepository } from '@repositories/report.repository';
import { auditService, type AuditService } from '@services/admin/audit.service';
import type { AdminActionContext } from '@services/admin/admin-user.service';
import { ApiError } from '@utils/ApiError';
import { buildCursorPage, normalizeCursorPagination } from '@utils/cursor-pagination';
import type { CursorPaginatedResult } from '@sawaar/shared';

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

export interface ReportQuery extends ReportFilters {
  cursor?: string;
  limit?: number;
}

/**
 * Creation was the only scope per docs/BACKEND_SPEC.md § 1.16 — the "Report
 * Post" engagement action. Sprint 16 (Admin Panel) fills in the admin
 * resolution queue this always anticipated (`report.model.ts`'s
 * `status`/`resolvedBy`/`resolutionNote` fields have existed since Sprint 9),
 * extending this same service rather than duplicating it elsewhere.
 */
export class ReportService {
  constructor(
    private readonly reportRepo: IReportRepository = reportRepository,
    private readonly auditSvc: AuditService = auditService,
  ) {}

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

  async listReports(query: ReportQuery): Promise<CursorPaginatedResult<ReportDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.reportRepo.list({ status: query.status, targetType: query.targetType }, cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );
    return { items: page.items.map(toReportDto), nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  async resolveReport(ctx: AdminActionContext, reportId: string, note: string | null): Promise<ReportDto> {
    return this.setStatus(ctx, reportId, 'resolved', note);
  }

  async dismissReport(ctx: AdminActionContext, reportId: string, note: string | null): Promise<ReportDto> {
    return this.setStatus(ctx, reportId, 'dismissed', note);
  }

  private async setStatus(
    ctx: AdminActionContext,
    reportId: string,
    status: Exclude<ReportStatus, 'open'>,
    note: string | null,
  ): Promise<ReportDto> {
    const existing = await this.reportRepo.findById(reportId);
    if (!existing) {
      throw ApiError.notFound('Report not found');
    }
    if (existing.status !== 'open') {
      throw ApiError.conflict('This report has already been reviewed');
    }

    const updated = await this.reportRepo.setStatus(reportId, status, ctx.adminId, note);
    if (!updated) {
      throw ApiError.notFound('Report not found');
    }

    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: status === 'resolved' ? 'report_resolved' : 'report_dismissed',
      entityType: 'report',
      entityId: new Types.ObjectId(reportId),
      previousValue: { status: 'open' },
      newValue: { status, note },
      ipAddress: ctx.ipAddress,
    });

    return toReportDto(updated);
  }
}

export const reportService = new ReportService();
