import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, PaginatedResult } from '@sawaar/shared';
import type { RecommendedCollaborator, SkillSuggestion } from '@/types/collaboration-recommendation.types';
import type { Collaboration } from '@/types/collaboration.types';

export const collaborationRecommendationApi = {
  async getRecommendedCollaborators(collaborationId: string): Promise<RecommendedCollaborator[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<RecommendedCollaborator[]>>(
      `/collaborations/${collaborationId}/recommendations`,
    );
    return data.data;
  },

  async getPopularCollaborations(query: { page?: number; limit?: number } = {}): Promise<PaginatedResult<Collaboration>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<Collaboration>>>(
      '/collaborations/popular',
      { params: query },
    );
    return data.data;
  },

  async getSuggestedSkills(): Promise<SkillSuggestion[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<SkillSuggestion[]>>('/collaborations/suggested-skills');
    return data.data;
  },
};
