import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse } from '@sawaar/shared';
import type {
  Attachment,
  Conversation,
  ConversationMemberRole,
  CreateGroupPayload,
  PresenceEntry,
} from '@/types/messaging.types';

interface MemberFlags {
  isPinned?: boolean;
  isArchived?: boolean;
  isMuted?: boolean;
}

export const conversationApi = {
  async createDirect(userId: string): Promise<Conversation> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Conversation>>('/conversations/direct', { userId });
    return data.data;
  },

  async createGroup(payload: CreateGroupPayload): Promise<Conversation> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Conversation>>('/conversations/groups', payload);
    return data.data;
  },

  async listMyConversations(includeArchived = false): Promise<Conversation[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Conversation[]>>('/conversations', {
      params: includeArchived ? { includeArchived: true } : {},
    });
    return data.data;
  },

  async searchConversations(q: string): Promise<Conversation[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Conversation[]>>('/conversations/search', {
      params: { q },
    });
    return data.data;
  },

  async getConversation(id: string): Promise<Conversation> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Conversation>>(`/conversations/${id}`);
    return data.data;
  },

  async getPresence(userIds: string[]): Promise<PresenceEntry[]> {
    if (userIds.length === 0) {
      return [];
    }
    const { data } = await axiosClient.get<ApiSuccessResponse<PresenceEntry[]>>('/conversations/presence', {
      params: { userIds: userIds.join(',') },
    });
    return data.data;
  },

  async updateGroup(id: string, title: string): Promise<Conversation> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Conversation>>(`/conversations/${id}`, { title });
    return data.data;
  },

  async addMembers(id: string, memberIds: string[]): Promise<Conversation> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Conversation>>(`/conversations/${id}/members`, {
      memberIds,
    });
    return data.data;
  },

  async removeMember(id: string, userId: string): Promise<Conversation> {
    const { data } = await axiosClient.delete<ApiSuccessResponse<Conversation>>(
      `/conversations/${id}/members/${userId}`,
    );
    return data.data;
  },

  async leaveConversation(id: string): Promise<void> {
    await axiosClient.post(`/conversations/${id}/leave`);
  },

  async transferOwnership(id: string, userId: string): Promise<Conversation> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Conversation>>(
      `/conversations/${id}/transfer-ownership`,
      { userId },
    );
    return data.data;
  },

  async setFlags(id: string, flags: MemberFlags): Promise<Conversation> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Conversation>>(`/conversations/${id}/flags`, flags);
    return data.data;
  },

  async deleteConversation(id: string): Promise<void> {
    await axiosClient.delete(`/conversations/${id}`);
  },

  async searchSharedFiles(id: string, type?: Attachment['type']): Promise<Attachment[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Attachment[]>>(`/conversations/${id}/files`, {
      params: type ? { type } : {},
    });
    return data.data;
  },
};

export type { ConversationMemberRole };
