import type { Request, Response } from 'express';
import { designerAnalyticsService } from '@services/analytics/designer-analytics.service';
import { recruiterAnalyticsService } from '@services/analytics/recruiter-analytics.service';
import { communityAnalyticsService } from '@services/analytics/community-analytics.service';
import { insightGeneratorService } from '@services/analytics/insight-generator.service';
import { exportService, type ReportData } from '@services/analytics/export.service';
import type { ExportQueryDto } from '@validators/analytics.dto';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';

/** Reads the admin-only `:id` param when present, falling back to the caller's own id — the same optional-param-with-role-gated-route pattern documented on routes/analytics.routes.ts. */
function resolveSubjectId(req: Request): string {
  const paramId = (req.validated?.params as { id?: string } | undefined)?.id;
  return paramId ?? requireUserId(req);
}

async function sendReport(res: Response, report: ReportData, format: ExportQueryDto['format'], filenameBase: string): Promise<void> {
  const dateStamp = new Date().toISOString().slice(0, 10);
  if (format === 'pdf') {
    const buffer = await exportService.toPdf(report);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}-${dateStamp}.pdf"`);
    res.send(buffer);
    return;
  }
  const csv = exportService.toCsv(report);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}-${dateStamp}.csv"`);
  res.send(csv);
}

export async function getDesignerAnalytics(req: Request, res: Response): Promise<void> {
  const designerId = resolveSubjectId(req);
  const dto = await designerAnalyticsService.getAnalytics(designerId);
  const insights = insightGeneratorService.generateForDesigner(dto);
  ApiResponse.ok(res, { ...dto, insights });
}

export async function exportDesignerAnalytics(req: Request, res: Response): Promise<void> {
  const designerId = resolveSubjectId(req);
  const { format } = req.validated?.query as ExportQueryDto;
  const dto = await designerAnalyticsService.getAnalytics(designerId);
  const report = exportService.buildDesignerReport(dto, 'All Time');
  await sendReport(res, report, format, 'designer-analytics');
}

export async function getRecruiterAnalytics(req: Request, res: Response): Promise<void> {
  const recruiterId = resolveSubjectId(req);
  const dto = await recruiterAnalyticsService.getAnalytics(recruiterId);
  const insights = insightGeneratorService.generateForRecruiter(dto);
  ApiResponse.ok(res, { ...dto, insights });
}

export async function exportRecruiterAnalytics(req: Request, res: Response): Promise<void> {
  const recruiterId = resolveSubjectId(req);
  const { format } = req.validated?.query as ExportQueryDto;
  const dto = await recruiterAnalyticsService.getAnalytics(recruiterId);
  const report = exportService.buildRecruiterReport(dto, 'All Time');
  await sendReport(res, report, format, 'recruiter-analytics');
}

export async function getCommunityAnalytics(_req: Request, res: Response): Promise<void> {
  const dto = await communityAnalyticsService.getAnalytics();
  const insights = insightGeneratorService.generateForCommunity(dto);
  ApiResponse.ok(res, { ...dto, insights });
}

export async function exportCommunityAnalytics(req: Request, res: Response): Promise<void> {
  const { format } = req.validated?.query as ExportQueryDto;
  const dto = await communityAnalyticsService.getAnalytics();
  const report = exportService.buildCommunityReport(dto, 'All Time');
  await sendReport(res, report, format, 'community-analytics');
}
