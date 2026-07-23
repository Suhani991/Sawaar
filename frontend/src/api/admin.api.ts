import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, CursorPaginatedResult, PaginatedResult } from '@sawaar/shared';
import type {
  AdminDashboard,
  AdminJobFilters,
  AdminReport,
  AdminUser,
  AdminUserActivity,
  AdminUserFilters,
  AdminApplication,
  AiMonitoring,
  AuditLogEntry,
  AuditLogFilters,
  ContentModerationAction,
  ContentTargetType,
  ModerationFeedEntry,
  ModerationHistoryEntry,
  PlatformConfiguration,
  ReportStatus,
  ReportTargetType,
  UpdatePlatformConfigurationPayload,
} from '@/types/admin.types';
import type { UserRole } from '@/types/auth.types';
import type { Job, JobStatus } from '@/types/job.types';

export const adminApi = {
  async getDashboard(): Promise<AdminDashboard> {
    const { data } = await axiosClient.get<ApiSuccessResponse<AdminDashboard>>('/admin/dashboard');
    return data.data;
  },

  // ---- User Management ----
  async listUsers(filters: AdminUserFilters = {}): Promise<PaginatedResult<AdminUser>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<AdminUser>>>('/admin/users', {
      params: filters,
    });
    return data.data;
  },

  async getUserActivity(userId: string): Promise<AdminUserActivity> {
    const { data } = await axiosClient.get<ApiSuccessResponse<AdminUserActivity>>(`/admin/users/${userId}/activity`);
    return data.data;
  },

  async suspendUser(userId: string, reason?: string): Promise<AdminUser> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AdminUser>>(`/admin/users/${userId}/suspend`, {
      reason,
    });
    return data.data;
  },

  async reactivateUser(userId: string): Promise<AdminUser> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AdminUser>>(`/admin/users/${userId}/reactivate`);
    return data.data;
  },

  async setUserVerified(userId: string, isVerified: boolean): Promise<AdminUser> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AdminUser>>(`/admin/users/${userId}/verify`, {
      isVerified,
    });
    return data.data;
  },

  async resetUserPassword(userId: string): Promise<void> {
    await axiosClient.post(`/admin/users/${userId}/reset-password`);
  },

  async assignUserRole(userId: string, role: UserRole): Promise<AdminUser> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<AdminUser>>(`/admin/users/${userId}/role`, { role });
    return data.data;
  },

  async deleteUser(userId: string): Promise<void> {
    await axiosClient.delete(`/admin/users/${userId}`);
  },

  // ---- Content Moderation ----
  async moderateContent(
    targetType: ContentTargetType,
    targetId: string,
    action: ContentModerationAction,
    options: { reportId?: string; note?: string } = {},
  ): Promise<void> {
    await axiosClient.post(`/admin/moderation/${targetType}/${targetId}`, { action, ...options });
  },

  async getModerationHistory(targetType: ContentTargetType, targetId: string): Promise<ModerationHistoryEntry[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<ModerationHistoryEntry[]>>(
      `/admin/moderation/${targetType}/${targetId}/history`,
    );
    return data.data;
  },

  async listRecentModerationActions(query: { cursor?: string; limit?: number } = {}): Promise<ModerationFeedEntry[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<ModerationFeedEntry[]>>('/admin/moderation/recent', {
      params: query,
    });
    return data.data;
  },

  // ---- Job Moderation ----
  async listJobs(filters: AdminJobFilters = {}): Promise<PaginatedResult<Job>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<Job>>>('/admin/jobs', {
      params: filters,
    });
    return data.data;
  },

  async listExpiredJobs(query: { page?: number; limit?: number } = {}): Promise<PaginatedResult<Job>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<Job>>>('/admin/jobs/expired', {
      params: query,
    });
    return data.data;
  },

  async setJobStatus(jobId: string, status: JobStatus): Promise<Job> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Job>>(`/admin/jobs/${jobId}/status`, { status });
    return data.data;
  },

  async listJobApplications(
    jobId: string,
    query: { cursor?: string; limit?: number } = {},
  ): Promise<AdminApplication[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<AdminApplication[]>>(
      `/admin/jobs/${jobId}/applications`,
      { params: query },
    );
    return data.data;
  },

  // ---- Report Management ----
  async listReports(
    filters: { status?: ReportStatus; targetType?: ReportTargetType; cursor?: string; limit?: number } = {},
  ): Promise<CursorPaginatedResult<AdminReport>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<AdminReport>>>('/admin/reports', {
      params: filters,
    });
    return data.data;
  },

  async resolveReport(reportId: string, note?: string): Promise<AdminReport> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AdminReport>>(`/admin/reports/${reportId}/resolve`, {
      note,
    });
    return data.data;
  },

  async dismissReport(reportId: string, note?: string): Promise<AdminReport> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AdminReport>>(`/admin/reports/${reportId}/dismiss`, {
      note,
    });
    return data.data;
  },

  // ---- AI Monitoring ----
  async getAiMonitoring(): Promise<AiMonitoring> {
    const { data } = await axiosClient.get<ApiSuccessResponse<AiMonitoring>>('/admin/ai/monitoring');
    return data.data;
  },

  // ---- Platform Settings ----
  async getConfiguration(): Promise<PlatformConfiguration> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PlatformConfiguration>>('/admin/settings');
    return data.data;
  },

  async updateConfiguration(payload: UpdatePlatformConfigurationPayload): Promise<PlatformConfiguration> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<PlatformConfiguration>>('/admin/settings', payload);
    return data.data;
  },

  // ---- Audit Logs ----
  async listAuditLogs(filters: AuditLogFilters = {}): Promise<CursorPaginatedResult<AuditLogEntry>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<AuditLogEntry>>>(
      '/admin/audit-logs',
      { params: filters },
    );
    return data.data;
  },
};
