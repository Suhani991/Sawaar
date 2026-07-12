import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, PaginatedResult } from '@sawaar/shared';
import type {
  GenerateRecommendationsResult,
  JobRecommendation,
  ListRecommendationsQuery,
  RecommendationExplanation,
} from '@/types/talentmatch.types';

export const talentMatchApi = {
  async generateRecommendations(jobId: string): Promise<GenerateRecommendationsResult> {
    const { data } = await axiosClient.post<ApiSuccessResponse<GenerateRecommendationsResult>>(
      `/jobs/${jobId}/recommendations/generate`,
    );
    return data.data;
  },

  async refreshRecommendations(jobId: string): Promise<GenerateRecommendationsResult> {
    const { data } = await axiosClient.post<ApiSuccessResponse<GenerateRecommendationsResult>>(
      `/jobs/${jobId}/recommendations/refresh`,
    );
    return data.data;
  },

  async listTopCandidates(
    jobId: string,
    query: ListRecommendationsQuery = {},
  ): Promise<PaginatedResult<JobRecommendation>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<JobRecommendation>>>(
      `/jobs/${jobId}/recommendations`,
      { params: query },
    );
    return data.data;
  },

  async getRecommendationDetail(id: string): Promise<JobRecommendation> {
    const { data } = await axiosClient.get<ApiSuccessResponse<JobRecommendation>>(
      `/job-recommendations/${id}`,
    );
    return data.data;
  },

  async explainRecommendation(id: string): Promise<RecommendationExplanation> {
    const { data } = await axiosClient.get<ApiSuccessResponse<RecommendationExplanation>>(
      `/job-recommendations/${id}/explain`,
    );
    return data.data;
  },
};
