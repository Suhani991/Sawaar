import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, CursorPaginatedResult } from '@sawaar/shared';
import type { Invitation, InvitationStatus, SendInvitationPayload } from '@/types/collaboration-invitation.types';

export interface InvitationFeedQuery {
  status?: InvitationStatus;
  cursor?: string;
  limit?: number;
}

export const collaborationInvitationApi = {
  async sendInvitation(collaborationId: string, payload: SendInvitationPayload): Promise<Invitation> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Invitation>>(
      `/collaborations/${collaborationId}/invitations`,
      payload,
    );
    return data.data;
  },

  async listCollaborationInvitations(collaborationId: string, status?: InvitationStatus): Promise<Invitation[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Invitation[]>>(
      `/collaborations/${collaborationId}/invitations`,
      { params: { status } },
    );
    return data.data;
  },

  async acceptInvitation(invitationId: string): Promise<Invitation> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Invitation>>(`/invitations/${invitationId}/accept`);
    return data.data;
  },

  async rejectInvitation(invitationId: string): Promise<Invitation> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Invitation>>(`/invitations/${invitationId}/reject`);
    return data.data;
  },

  async withdrawInvitation(invitationId: string): Promise<void> {
    await axiosClient.delete(`/invitations/${invitationId}`);
  },

  async listMyInvitations(query: InvitationFeedQuery = {}): Promise<CursorPaginatedResult<Invitation>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Invitation>>>('/invitations/me', {
      params: query,
    });
    return data.data;
  },
};
