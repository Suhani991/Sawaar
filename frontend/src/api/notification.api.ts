import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, CursorPaginatedResult } from '@sawaar/shared';
import type { NotificationCategory, NotificationGroup, NotificationPreferences } from '@/types/notification.types';

interface ListQuery {
  category?: NotificationCategory;
  unreadOnly?: boolean;
  archived?: boolean;
  cursor?: string;
  limit?: number;
}

export const notificationApi = {
  async listNotifications(query: ListQuery = {}): Promise<CursorPaginatedResult<NotificationGroup>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<NotificationGroup>>>(
      '/notifications',
      { params: query },
    );
    return data.data;
  },

  async searchNotifications(q: string, query: { cursor?: string; limit?: number } = {}): Promise<CursorPaginatedResult<NotificationGroup>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<NotificationGroup>>>(
      '/notifications/search',
      { params: { q, ...query } },
    );
    return data.data;
  },

  async getUnreadCount(): Promise<number> {
    const { data } = await axiosClient.get<ApiSuccessResponse<{ unreadCount: number }>>('/notifications/unread-count');
    return data.data.unreadCount;
  },

  async markRead(id: string): Promise<NotificationGroup> {
    const { data } = await axiosClient.post<ApiSuccessResponse<NotificationGroup>>(`/notifications/${id}/read`);
    return data.data;
  },

  async markAllRead(): Promise<number> {
    const { data } = await axiosClient.post<ApiSuccessResponse<{ modified: number }>>('/notifications/mark-all-read');
    return data.data.modified;
  },

  async archiveNotification(id: string): Promise<NotificationGroup> {
    const { data } = await axiosClient.post<ApiSuccessResponse<NotificationGroup>>(`/notifications/${id}/archive`);
    return data.data;
  },

  async unarchiveNotification(id: string): Promise<NotificationGroup> {
    const { data } = await axiosClient.post<ApiSuccessResponse<NotificationGroup>>(`/notifications/${id}/unarchive`);
    return data.data;
  },

  async deleteNotification(id: string): Promise<void> {
    await axiosClient.delete(`/notifications/${id}`);
  },

  async getPreferences(): Promise<NotificationPreferences> {
    const { data } = await axiosClient.get<ApiSuccessResponse<NotificationPreferences>>('/notifications/preferences');
    return data.data;
  },

  async updatePreferences(update: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<NotificationPreferences>>(
      '/notifications/preferences',
      update,
    );
    return data.data;
  },
};
