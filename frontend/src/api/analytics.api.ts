import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse } from '@sawaar/shared';
import type {
  CommunityAnalytics,
  DesignerAnalytics,
  ExportFormat,
  RecruiterAnalytics,
} from '@/types/analytics.types';

async function downloadExport(url: string, format: ExportFormat, filename: string): Promise<void> {
  const response = await axiosClient.get<Blob>(url, {
    params: { format },
    responseType: 'blob',
  });
  const objectUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `${filename}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export const analyticsApi = {
  async getDesignerAnalytics(): Promise<DesignerAnalytics> {
    const { data } = await axiosClient.get<ApiSuccessResponse<DesignerAnalytics>>('/analytics/designer');
    return data.data;
  },

  async getRecruiterAnalytics(): Promise<RecruiterAnalytics> {
    const { data } = await axiosClient.get<ApiSuccessResponse<RecruiterAnalytics>>('/analytics/recruiter');
    return data.data;
  },

  async getCommunityAnalytics(): Promise<CommunityAnalytics> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CommunityAnalytics>>('/analytics/community');
    return data.data;
  },

  exportDesignerAnalytics(format: ExportFormat): Promise<void> {
    return downloadExport('/analytics/designer/export', format, 'designer-analytics');
  },

  exportRecruiterAnalytics(format: ExportFormat): Promise<void> {
    return downloadExport('/analytics/recruiter/export', format, 'recruiter-analytics');
  },

  exportCommunityAnalytics(format: ExportFormat): Promise<void> {
    return downloadExport('/analytics/community/export', format, 'community-analytics');
  },
};
