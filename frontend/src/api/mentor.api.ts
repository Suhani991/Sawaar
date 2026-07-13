import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, PaginatedResult } from '@sawaar/shared';
import type {
  ChatResult,
  MentorConversation,
  MentorRecommendation,
  MentorTask,
  MentorTurn,
} from '@/types/mentor.types';

export const mentorApi = {
  async runTask(
    task: MentorTask,
    options: { projectId?: string; force?: boolean } = {},
  ): Promise<MentorRecommendation> {
    const { data } = await axiosClient.post<ApiSuccessResponse<MentorRecommendation>>(
      `/mentor/tasks/${task}`,
      options,
    );
    return data.data;
  },

  async listRecommendations(): Promise<MentorRecommendation[]> {
    const { data } =
      await axiosClient.get<ApiSuccessResponse<MentorRecommendation[]>>('/mentor/recommendations');
    return data.data;
  },

  async chat(message: string, conversationId?: string): Promise<ChatResult> {
    const { data } = await axiosClient.post<ApiSuccessResponse<ChatResult>>('/mentor/chat', {
      message,
      conversationId,
    });
    return data.data;
  },

  async listConversations(): Promise<PaginatedResult<MentorConversation>> {
    const { data } =
      await axiosClient.get<ApiSuccessResponse<PaginatedResult<MentorConversation>>>(
        '/mentor/conversations',
      );
    return data.data;
  },

  async getTranscript(conversationId: string): Promise<MentorTurn[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<MentorTurn[]>>(
      `/mentor/conversations/${conversationId}`,
    );
    return data.data;
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await axiosClient.delete(`/mentor/conversations/${conversationId}`);
  },
};
