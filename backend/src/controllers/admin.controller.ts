import type { Request, Response } from 'express';
import { adminDashboardService } from '@services/admin/admin-dashboard.service';
import { adminUserService, type AdminActionContext } from '@services/admin/admin-user.service';
import { moderationService } from '@services/admin/moderation.service';
import { jobModerationService } from '@services/admin/job-moderation.service';
import { reportService } from '@services/report.service';
import { aiMonitoringService } from '@services/admin/ai-monitoring.service';
import { configurationService } from '@services/admin/configuration.service';
import { auditService } from '@services/admin/audit.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import { normalizePagination } from '@utils/pagination';
import { decodeCursor } from '@utils/cursor-pagination';
import type {
  AdminJobFiltersQueryDto,
  AdminUserFiltersQueryDto,
  AssignRoleDto,
  AuditLogQueryDto,
  JobApplicationsQueryDto,
  ModerateContentDto,
  ModerationFeedQueryDto,
  PaginationQueryDto,
  ReportFiltersQueryDto,
  ReviewReportDto,
  SetJobStatusDto,
  SetVerifiedDto,
  SuspendUserDto,
  UpdateConfigurationDto,
} from '@validators/admin.dto';

/** Every admin-facing handler reads its context this way — the admin's id/role for permission
 *  re-checks in the service layer, and the request IP for `AdminAuditLog`. */
function buildContext(req: Request): AdminActionContext {
  return {
    adminId: requireUserId(req),
    adminRole: req.user!.role,
    ipAddress: req.ip ?? null,
  };
}

// ---- Dashboard ----

export async function getDashboard(_req: Request, res: Response): Promise<void> {
  const dashboard = await adminDashboardService.getDashboard();
  ApiResponse.ok(res, dashboard);
}

// ---- User Management ----

export async function listUsers(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as AdminUserFiltersQueryDto;
  const pagination = normalizePagination(query);
  const result = await adminUserService.listUsers(
    { role: query.role, isSuspended: query.isSuspended, isVerified: query.isVerified, q: query.q },
    pagination,
  );
  ApiResponse.ok(res, result);
}

export async function getUserActivity(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const activity = await adminUserService.getUserActivity(id);
  ApiResponse.ok(res, activity);
}

export async function suspendUser(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const { reason } = req.validated?.body as SuspendUserDto;
  const user = await adminUserService.suspendUser(buildContext(req), id, reason ?? null);
  ApiResponse.ok(res, user, 'User suspended');
}

export async function reactivateUser(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const user = await adminUserService.reactivateUser(buildContext(req), id);
  ApiResponse.ok(res, user, 'User reactivated');
}

export async function setUserVerified(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const { isVerified } = req.validated?.body as SetVerifiedDto;
  const user = await adminUserService.setVerified(buildContext(req), id, isVerified);
  ApiResponse.ok(res, user, 'Verification status updated');
}

export async function assignUserRole(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const { role } = req.validated?.body as AssignRoleDto;
  const user = await adminUserService.assignRole(buildContext(req), id, role);
  ApiResponse.ok(res, user, 'Role updated');
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  await adminUserService.deleteUser(buildContext(req), id);
  ApiResponse.noContent(res);
}

export async function resetUserPassword(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  await adminUserService.resetPassword(buildContext(req), id);
  ApiResponse.ok(res, null, 'Password reset email sent');
}

// ---- Content Moderation ----

export async function moderateContent(req: Request, res: Response): Promise<void> {
  const { targetType, targetId } = req.validated?.params as {
    targetType: 'post' | 'comment' | 'portfolioProject' | 'collaboration';
    targetId: string;
  };
  const dto = req.validated?.body as ModerateContentDto;
  await moderationService.moderate(buildContext(req), { targetType, targetId, ...dto });
  ApiResponse.ok(res, null, 'Moderation action recorded');
}

export async function getModerationHistory(req: Request, res: Response): Promise<void> {
  const { targetType, targetId } = req.validated?.params as {
    targetType: 'post' | 'comment' | 'portfolioProject' | 'collaboration';
    targetId: string;
  };
  const history = await moderationService.getHistory(targetType, targetId);
  ApiResponse.ok(res, history);
}

export async function listRecentModerationActions(req: Request, res: Response): Promise<void> {
  const { cursor, limit } = req.validated?.query as ModerationFeedQueryDto;
  const fetchLimit = limit ?? 20;
  const actions = await moderationService.listRecentActions(cursor ? decodeCursor(cursor) : null, fetchLimit);
  ApiResponse.ok(res, actions);
}

// ---- Job Moderation ----

export async function listJobs(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as AdminJobFiltersQueryDto;
  const pagination = normalizePagination(query);
  const result = await jobModerationService.listJobs(
    { status: query.status, recruiterId: query.recruiterId, category: query.category, q: query.q },
    pagination,
  );
  ApiResponse.ok(res, result);
}

export async function listExpiredJobs(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as PaginationQueryDto;
  const pagination = normalizePagination(query);
  const result = await jobModerationService.listExpiredJobs(pagination);
  ApiResponse.ok(res, result);
}

export async function setJobStatus(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const { status } = req.validated?.body as SetJobStatusDto;
  const job = await jobModerationService.setJobStatus(buildContext(req), id, status);
  ApiResponse.ok(res, job, 'Job status updated');
}

export async function listJobApplications(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const { cursor, limit } = req.validated?.query as JobApplicationsQueryDto;
  const fetchLimit = limit ?? 20;
  const applications = await jobModerationService.listApplicationsForJob(
    id,
    cursor ? decodeCursor(cursor) : null,
    fetchLimit,
  );
  ApiResponse.ok(res, applications);
}

// ---- Report Management ----

export async function listReports(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as ReportFiltersQueryDto;
  const result = await reportService.listReports(query);
  ApiResponse.ok(res, result);
}

export async function resolveReport(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const { note } = req.validated?.body as ReviewReportDto;
  const report = await reportService.resolveReport(buildContext(req), id, note ?? null);
  ApiResponse.ok(res, report, 'Report resolved');
}

export async function dismissReport(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const { note } = req.validated?.body as ReviewReportDto;
  const report = await reportService.dismissReport(buildContext(req), id, note ?? null);
  ApiResponse.ok(res, report, 'Report dismissed');
}

// ---- AI Monitoring ----

export async function getAiMonitoring(_req: Request, res: Response): Promise<void> {
  const overview = await aiMonitoringService.getOverview();
  ApiResponse.ok(res, overview);
}

// ---- Platform Settings ----

export async function getConfiguration(_req: Request, res: Response): Promise<void> {
  const config = await configurationService.getConfiguration();
  ApiResponse.ok(res, config);
}

export async function updateConfiguration(req: Request, res: Response): Promise<void> {
  const dto = req.validated?.body as UpdateConfigurationDto;
  const config = await configurationService.updateConfiguration(buildContext(req), dto);
  ApiResponse.ok(res, config, 'Platform configuration updated');
}

// ---- Audit Logs ----

export async function listAuditLogs(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as AuditLogQueryDto;
  const result = await auditService.list(query);
  ApiResponse.ok(res, result);
}
