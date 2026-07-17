import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse } from '@sawaar/shared';

export type ReportTargetType = 'user' | 'post' | 'portfolioProject' | 'job' | 'comment';
export type ReportReason = 'spam' | 'harassment' | 'inappropriate_content' | 'fake_profile' | 'other';

export interface CreateReportPayload {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details?: string;
}

export interface Report {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export const reportApi = {
  async createReport(payload: CreateReportPayload): Promise<Report> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Report>>('/reports', payload);
    return data.data;
  },
};
