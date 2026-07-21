import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, CursorPaginatedResult } from '@sawaar/shared';
import type { Message, ReactionSummary, SendMessagePayload } from '@/types/messaging.types';

interface FeedQuery {
  cursor?: string;
  limit?: number;
}

export const messageApi = {
  async listMessages(conversationId: string, query: FeedQuery = {}): Promise<CursorPaginatedResult<Message>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Message>>>(
      `/conversations/${conversationId}/messages`,
      { params: query },
    );
    return data.data;
  },

  /** REST fallback for a text/share message — the socket `sendMessage` event is the primary path. */
  async sendMessage(conversationId: string, payload: SendMessagePayload): Promise<Message> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Message>>(
      `/conversations/${conversationId}/messages`,
      payload,
    );
    return data.data;
  },

  async sendAttachmentMessage(
    conversationId: string,
    files: File[],
    extras: { text?: string; replyToId?: string } = {},
  ): Promise<Message> {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    if (extras.text) {
      form.append('text', extras.text);
    }
    if (extras.replyToId) {
      form.append('replyToId', extras.replyToId);
    }
    const { data } = await axiosClient.post<ApiSuccessResponse<Message>>(
      `/conversations/${conversationId}/messages/attachments`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data;
  },

  async markRead(conversationId: string, messageId: string): Promise<void> {
    await axiosClient.post(`/conversations/${conversationId}/messages/read`, { messageId });
  },

  async searchMessages(q: string, query: FeedQuery = {}): Promise<CursorPaginatedResult<Message>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Message>>>('/messages/search', {
      params: { q, ...query },
    });
    return data.data;
  },

  async editMessage(messageId: string, text: string): Promise<Message> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Message>>(`/messages/${messageId}`, { text });
    return data.data;
  },

  async deleteMessage(messageId: string): Promise<Message> {
    const { data } = await axiosClient.delete<ApiSuccessResponse<Message>>(`/messages/${messageId}`);
    return data.data;
  },

  async forwardMessage(messageId: string, conversationId: string): Promise<Message> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Message>>(`/messages/${messageId}/forward`, {
      conversationId,
    });
    return data.data;
  },

  async toggleReaction(messageId: string, emoji: string): Promise<ReactionSummary[]> {
    const { data } = await axiosClient.post<ApiSuccessResponse<ReactionSummary[]>>(
      `/messages/${messageId}/reactions`,
      { emoji },
    );
    return data.data;
  },
};
