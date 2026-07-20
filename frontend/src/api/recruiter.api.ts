import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse } from '@sawaar/shared';
import type { JobAnalytics, RecruiterDashboard } from '@/types/recruiter.types';

export const recruiterApi = {
  async getDashboard(): Promise<RecruiterDashboard> {
    const { data } = await axiosClient.get<ApiSuccessResponse<RecruiterDashboard>>('/recruiter/dashboard');
    return data.data;
  },

  async getOverallAnalytics(): Promise<JobAnalytics> {
    const { data } = await axiosClient.get<ApiSuccessResponse<JobAnalytics>>('/recruiter/analytics');
    return data.data;
  },

  async getJobAnalytics(jobId: string): Promise<JobAnalytics> {
    const { data } = await axiosClient.get<ApiSuccessResponse<JobAnalytics>>(`/jobs/${jobId}/analytics`);
    return data.data;
  },
};
