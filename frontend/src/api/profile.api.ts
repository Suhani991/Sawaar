import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, PaginatedResult } from '@sawaar/shared';
import type {
  OwnerProfile,
  ProfileSearchQuery,
  PublicProfile,
  UpdateProfilePayload,
} from '@/types/profile.types';

export const profileApi = {
  async getMyProfile(): Promise<OwnerProfile> {
    const { data } = await axiosClient.get<ApiSuccessResponse<OwnerProfile>>('/profiles/me');
    return data.data;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<OwnerProfile> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<OwnerProfile>>(
      '/profiles/me',
      payload,
    );
    return data.data;
  },

  async deleteProfile(): Promise<void> {
    await axiosClient.delete('/profiles/me');
  },

  async uploadPhoto(file: File): Promise<{ photoUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await axiosClient.post<ApiSuccessResponse<{ photoUrl: string }>>(
      '/profiles/me/photo',
      formData,
    );
    return data.data;
  },

  async uploadCover(file: File): Promise<{ coverUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await axiosClient.post<ApiSuccessResponse<{ coverUrl: string }>>(
      '/profiles/me/cover',
      formData,
    );
    return data.data;
  },

  async getPublicProfileByUsername(username: string): Promise<PublicProfile> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PublicProfile>>(
      `/profiles/username/${username}`,
    );
    return data.data;
  },

  /** Used by the Community Feed to resolve a post/comment author's display name and photo from their userId. */
  async getPublicProfileById(userId: string): Promise<PublicProfile> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PublicProfile>>(`/profiles/${userId}`);
    return data.data;
  },

  async searchProfiles(query: ProfileSearchQuery): Promise<PaginatedResult<PublicProfile>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<PublicProfile>>>(
      '/profiles/search',
      { params: query },
    );
    return data.data;
  },
};
