import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, CursorPaginatedResult } from '@sawaar/shared';
import type {
  Application,
  ApplicationStatus,
  CreateApplicationPayload,
  UpdateApplicationStatusPayload,
} from '@/types/job-application.types';

export interface ApplicationFeedQuery {
  cursor?: string;
  limit?: number;
}

export interface ListApplicantsQuery extends ApplicationFeedQuery {
  status?: ApplicationStatus;
}

export const jobApplicationApi = {
  async apply(jobId: string, payload: CreateApplicationPayload, resumeFile?: File): Promise<Application> {
    const form = new FormData();
    if (payload.coverNote) form.append('coverNote', payload.coverNote);
    if (payload.attachedPortfolioProjectId) {
      form.append('attachedPortfolioProjectId', payload.attachedPortfolioProjectId);
    }
    if (resumeFile) form.append('resume', resumeFile);

    const { data } = await axiosClient.post<ApiSuccessResponse<Application>>(
      `/jobs/${jobId}/applications`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data;
  },

  async withdraw(applicationId: string): Promise<void> {
    await axiosClient.delete(`/applications/${applicationId}`);
  },

  async listMyApplications(query: ApplicationFeedQuery = {}): Promise<CursorPaginatedResult<Application>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Application>>>(
      '/applications/me',
      { params: query },
    );
    return data.data;
  },

  async listApplicants(
    jobId: string,
    query: ListApplicantsQuery = {},
  ): Promise<CursorPaginatedResult<Application>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Application>>>(
      `/jobs/${jobId}/applicants`,
      { params: query },
    );
    return data.data;
  },

  async getApplication(applicationId: string): Promise<Application> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Application>>(`/applications/${applicationId}`);
    return data.data;
  },

  async updateStatus(applicationId: string, payload: UpdateApplicationStatusPayload): Promise<Application> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Application>>(
      `/applications/${applicationId}/status`,
      payload,
    );
    return data.data;
  },
};
