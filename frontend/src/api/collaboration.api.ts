import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, PaginatedResult } from '@sawaar/shared';
import type {
  Collaboration,
  CollaborationMember,
  CreateCollaborationPayload,
  ListPublicCollaborationsQuery,
  UpdateCollaborationPayload,
} from '@/types/collaboration.types';

export const collaborationApi = {
  async createCollaboration(
    payload: CreateCollaborationPayload,
    moodBoard?: File,
    referenceImages: File[] = [],
  ): Promise<Collaboration> {
    const form = new FormData();
    form.append('title', payload.title);
    form.append('description', payload.description);
    form.append('category', payload.category);
    // Repeating the same field name (not JSON-encoding) is what makes multer
    // populate req.body.requiredSkills as a string array rather than a string —
    // same pattern Post creation uses for `hashtags` over multipart.
    payload.requiredSkills?.forEach((skill) => form.append('requiredSkills', skill));
    payload.expectedDeliverables?.forEach((item) => form.append('expectedDeliverables', item));
    if (payload.projectType) form.append('projectType', payload.projectType);
    if (payload.visibility) form.append('visibility', payload.visibility);
    if (payload.maxTeamSize) form.append('maxTeamSize', String(payload.maxTeamSize));
    if (moodBoard) form.append('moodBoard', moodBoard);
    for (const file of referenceImages) {
      form.append('referenceImages', file);
    }

    const { data } = await axiosClient.post<ApiSuccessResponse<Collaboration>>('/collaborations', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  async getCollaboration(id: string): Promise<Collaboration> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Collaboration>>(`/collaborations/${id}`);
    return data.data;
  },

  async listMyCollaborations(query: { page?: number; limit?: number } = {}): Promise<PaginatedResult<Collaboration>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<Collaboration>>>('/collaborations/me', {
      params: query,
    });
    return data.data;
  },

  async listPublicCollaborations(
    query: ListPublicCollaborationsQuery = {},
  ): Promise<PaginatedResult<Collaboration>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<Collaboration>>>('/collaborations', {
      params: query,
    });
    return data.data;
  },

  async updateCollaboration(id: string, payload: UpdateCollaborationPayload): Promise<Collaboration> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Collaboration>>(`/collaborations/${id}`, payload);
    return data.data;
  },

  async deleteCollaboration(id: string): Promise<void> {
    await axiosClient.delete(`/collaborations/${id}`);
  },

  async completeCollaboration(id: string): Promise<Collaboration> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Collaboration>>(`/collaborations/${id}/complete`);
    return data.data;
  },

  async archiveCollaboration(id: string): Promise<Collaboration> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Collaboration>>(`/collaborations/${id}/archive`);
    return data.data;
  },

  async leaveCollaboration(id: string): Promise<void> {
    await axiosClient.post(`/collaborations/${id}/leave`);
  },

  async removeMember(id: string, memberId: string): Promise<void> {
    await axiosClient.delete(`/collaborations/${id}/members/${memberId}`);
  },

  async listMembers(id: string): Promise<CollaborationMember[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CollaborationMember[]>>(`/collaborations/${id}/members`);
    return data.data;
  },
};
