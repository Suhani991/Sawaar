import type { Request, Response } from 'express';
import { notificationService } from '@services/notification.service';
import { preferenceService } from '@services/notifications/preference.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type {
  ListNotificationsQueryDto,
  SearchNotificationsQueryDto,
  UpdatePreferencesDto,
} from '@validators/notification.dto';

export async function listNotifications(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as ListNotificationsQueryDto;
  const result = await notificationService.listNotifications(userId, query);
  ApiResponse.ok(res, result);
}

export async function searchNotifications(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as SearchNotificationsQueryDto;
  const result = await notificationService.searchNotifications(userId, query.q, query);
  ApiResponse.ok(res, result);
}

export async function getUnreadCount(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const unreadCount = await notificationService.getUnreadCount(userId);
  ApiResponse.ok(res, { unreadCount });
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const group = await notificationService.markRead(userId, id);
  ApiResponse.ok(res, group, 'Notification marked as read');
}

export async function markAllRead(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const modified = await notificationService.markAllRead(userId);
  ApiResponse.ok(res, { modified }, 'All notifications marked as read');
}

export async function archiveNotification(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const group = await notificationService.setArchived(userId, id, true);
  ApiResponse.ok(res, group, 'Notification archived');
}

export async function unarchiveNotification(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const group = await notificationService.setArchived(userId, id, false);
  ApiResponse.ok(res, group, 'Notification unarchived');
}

export async function deleteNotification(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await notificationService.deleteNotification(userId, id);
  ApiResponse.noContent(res);
}

export async function getPreferences(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const preferences = await preferenceService.getPreferences(userId);
  ApiResponse.ok(res, preferences);
}

export async function updatePreferences(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const dto = req.validated?.body as UpdatePreferencesDto;
  let preferences = await preferenceService.getPreferences(userId);
  if (dto.mutedCategories !== undefined) {
    preferences = await preferenceService.updateMutedCategories(userId, dto.mutedCategories);
  }
  if (dto.realtimeEnabled !== undefined) {
    preferences = await preferenceService.updateRealtimeEnabled(userId, dto.realtimeEnabled);
  }
  ApiResponse.ok(res, preferences, 'Preferences updated');
}
