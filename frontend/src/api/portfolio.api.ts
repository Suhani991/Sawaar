import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, PaginatedResult } from '@sawaar/shared';
import type {
  AiAnalysis,
  CreateProjectPayload,
  ListPublicProjectsQuery,
  PortfolioMedia,
  PortfolioProject,
  ProjectWithMedia,
  UpdateProjectPayload,
} from '@/types/portfolio.types';

export const portfolioApi = {
  async createProject(payload: CreateProjectPayload): Promise<PortfolioProject> {
    const { data } = await axiosClient.post<ApiSuccessResponse<PortfolioProject>>(
      '/portfolio-projects',
      payload,
    );
    return data.data;
  },

  async getProject(id: string): Promise<ProjectWithMedia> {
    const { data } = await axiosClient.get<ApiSuccessResponse<ProjectWithMedia>>(
      `/portfolio-projects/${id}`,
    );
    return data.data;
  },

  async listMyProjects(
    query: { page?: number; limit?: number } = {},
  ): Promise<PaginatedResult<PortfolioProject>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<PortfolioProject>>>(
      '/portfolio-projects/me',
      { params: query },
    );
    return data.data;
  },

  async listPublicProjects(
    query: ListPublicProjectsQuery = {},
  ): Promise<PaginatedResult<PortfolioProject>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<PortfolioProject>>>(
      '/portfolio-projects',
      { params: query },
    );
    return data.data;
  },

  async updateProject(id: string, payload: UpdateProjectPayload): Promise<PortfolioProject> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<PortfolioProject>>(
      `/portfolio-projects/${id}`,
      payload,
    );
    return data.data;
  },

  async deleteProject(id: string): Promise<void> {
    await axiosClient.delete(`/portfolio-projects/${id}`);
  },

  async setThumbnail(projectId: string, mediaId: string): Promise<PortfolioProject> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<PortfolioProject>>(
      `/portfolio-projects/${projectId}/thumbnail`,
      { mediaId },
    );
    return data.data;
  },

  async uploadMedia(projectId: string, files: File[]): Promise<PortfolioMedia[]> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    const { data } = await axiosClient.post<ApiSuccessResponse<PortfolioMedia[]>>(
      `/portfolio-projects/${projectId}/media`,
      formData,
    );
    return data.data;
  },

  async replaceMedia(mediaId: string, file: File): Promise<PortfolioMedia> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await axiosClient.put<ApiSuccessResponse<PortfolioMedia>>(
      `/portfolio-media/${mediaId}`,
      formData,
    );
    return data.data;
  },

  async deleteMedia(mediaId: string): Promise<void> {
    await axiosClient.delete(`/portfolio-media/${mediaId}`);
  },

  async reorderMedia(projectId: string, mediaIds: string[]): Promise<PortfolioMedia[]> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<PortfolioMedia[]>>(
      `/portfolio-projects/${projectId}/media/reorder`,
      { mediaIds },
    );
    return data.data;
  },

  async getAnalysis(mediaId: string): Promise<AiAnalysis | null> {
    const { data } = await axiosClient.get<ApiSuccessResponse<AiAnalysis | null>>(
      `/portfolio-media/${mediaId}/analysis`,
    );
    return data.data;
  },

  async retryAnalysis(mediaId: string): Promise<AiAnalysis> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AiAnalysis>>(
      `/portfolio-media/${mediaId}/analysis/retry`,
    );
    return data.data;
  },
};
