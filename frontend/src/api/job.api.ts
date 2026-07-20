import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, PaginatedResult } from '@sawaar/shared';
import type { CreateJobPayload, Job, UpdateJobPayload } from '@/types/job.types';

export interface ListPublicJobsQuery {
  q?: string;
  skill?: string;
  category?: string;
  type?: string;
  city?: string;
  remote?: boolean;
  page?: number;
  limit?: number;
}

export const jobApi = {
  async createJob(payload: CreateJobPayload): Promise<Job> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Job>>('/jobs', payload);
    return data.data;
  },

  async getJob(id: string): Promise<Job> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Job>>(`/jobs/${id}`);
    return data.data;
  },

  async listMyJobs(query: { page?: number; limit?: number } = {}): Promise<PaginatedResult<Job>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<Job>>>('/jobs/me', {
      params: query,
    });
    return data.data;
  },

  async listPublicJobs(query: ListPublicJobsQuery = {}): Promise<PaginatedResult<Job>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<Job>>>('/jobs', {
      params: query,
    });
    return data.data;
  },

  async updateJob(id: string, payload: UpdateJobPayload): Promise<Job> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Job>>(`/jobs/${id}`, payload);
    return data.data;
  },

  async deleteJob(id: string): Promise<void> {
    await axiosClient.delete(`/jobs/${id}`);
  },

  async publishJob(id: string): Promise<Job> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Job>>(`/jobs/${id}/publish`);
    return data.data;
  },

  async unpublishJob(id: string): Promise<Job> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Job>>(`/jobs/${id}/unpublish`);
    return data.data;
  },

  async archiveJob(id: string): Promise<Job> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Job>>(`/jobs/${id}/archive`);
    return data.data;
  },

  async duplicateJob(id: string): Promise<Job> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Job>>(`/jobs/${id}/duplicate`);
    return data.data;
  },
};
