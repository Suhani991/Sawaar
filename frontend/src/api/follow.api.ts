import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse } from '@sawaar/shared';

export const followApi = {
  async toggleFollow(userId: string): Promise<{ following: boolean }> {
    const { data } = await axiosClient.post<ApiSuccessResponse<{ following: boolean }>>(`/follows/${userId}`);
    return data.data;
  },

  async getFollowStatus(userId: string): Promise<{ following: boolean }> {
    const { data } = await axiosClient.get<ApiSuccessResponse<{ following: boolean }>>(
      `/follows/${userId}/status`,
    );
    return data.data;
  },
};
