import { Types } from 'mongoose';
import type { INotificationGroupRepository } from '@interfaces/notification-group-repository.interface';
import type { INotificationRepository } from '@interfaces/notification-repository.interface';
import type { INotificationDeliveryRepository } from '@interfaces/notification-delivery-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { NotificationCategory } from '@models/notification.model';
import { notificationGroupRepository } from '@repositories/notification-group.repository';
import { notificationRepository } from '@repositories/notification.repository';
import { notificationDeliveryRepository } from '@repositories/notification-delivery.repository';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { preferenceService, type PreferenceService } from '@services/notifications/preference.service';
import { notificationDispatcher, type NotificationDispatcher } from '@services/notifications/notification-dispatcher';
import { toNotificationGroupDto, type NotificationGroupDto } from '@services/notifications/dto';
import type { NotificationIntent } from '@services/notifications/notification-factory';
import { enrichDesigners, type DesignerSummary } from '@services/designer-summary';
import { ApiError } from '@utils/ApiError';
import { buildCursorPage, normalizeCursorPagination } from '@utils/cursor-pagination';
import { logger } from '@utils/logger';

export interface ListNotificationsQuery {
  category?: NotificationCategory;
  unreadOnly?: boolean;
  archived?: boolean;
  cursor?: string;
  limit?: number;
}

export interface NotificationPage {
  items: NotificationGroupDto[];
  nextCursor: string | null;
  hasMore: boolean;
}

/**
 * The single write/read path for the Notification & Activity Center.
 * `notify()` is the fan-in every one of the platform's ~30 event types
 * eventually calls (via `notification-listeners.ts`) — it never knows which
 * module triggered it, only the pre-built `NotificationIntent` (see
 * notification-factory.ts).
 */
export class NotificationService {
  constructor(
    private readonly groupRepo: INotificationGroupRepository = notificationGroupRepository,
    private readonly notificationRepo: INotificationRepository = notificationRepository,
    private readonly deliveryRepo: INotificationDeliveryRepository = notificationDeliveryRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly prefs: PreferenceService = preferenceService,
    private readonly dispatcher: NotificationDispatcher = notificationDispatcher,
  ) {}

  /** Persist + group + (maybe) push one event for one recipient. Never throws — a broken listener must not break the emitting request. */
  async notify(recipientId: string, actorId: string | null, intent: NotificationIntent): Promise<void> {
    try {
      if (recipientId === actorId) {
        return; // never notify a user about their own action
      }
      if (await this.prefs.isCategoryMuted(recipientId, intent.category)) {
        return;
      }

      const group = await this.groupRepo.incrementAndTouch({
        recipientId: new Types.ObjectId(recipientId),
        groupKey: intent.groupKey,
        category: intent.category,
        type: intent.type,
        priority: intent.priority,
        actorId: actorId ? new Types.ObjectId(actorId) : null,
      });

      const { title, body } = intent.summary(group.count);
      const updated = await this.groupRepo.updateSummary(group.id as string, {
        title,
        body,
        link: intent.link,
        metadata: intent.metadata,
      });
      if (!updated) {
        return;
      }

      const notification = await this.notificationRepo.create({
        recipientId: new Types.ObjectId(recipientId),
        actorId: actorId ? new Types.ObjectId(actorId) : null,
        category: intent.category,
        type: intent.type,
        priority: intent.priority,
        groupId: updated._id,
        title,
        body,
        link: intent.link,
        metadata: intent.metadata,
      });

      const realtimeEnabled = await this.prefs.isRealtimeEnabled(recipientId);
      await this.deliveryRepo.create({
        notificationId: notification._id,
        recipientId: new Types.ObjectId(recipientId),
        channel: 'socket',
        status: realtimeEnabled ? 'pending' : 'skipped',
      });

      if (realtimeEnabled) {
        const actorsById = await this.hydrateActors(updated.sampleActorIds.map((id) => id.toString()));
        const unreadCount = await this.groupRepo.countUnread(recipientId);
        this.dispatcher.dispatchCreated(recipientId, toNotificationGroupDto(updated, actorsById), unreadCount);
        await this.deliveryRepo.markStatus(notification.id as string, 'socket', 'delivered');
      }
    } catch (err) {
      logger.error('NotificationService.notify failed', {
        recipientId,
        type: intent.type,
        error: (err as Error).message,
      });
    }
  }

  async listNotifications(userId: string, query: ListNotificationsQuery): Promise<NotificationPage> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.groupRepo.listForRecipient(
      userId,
      { category: query.category, isRead: query.unreadOnly ? false : undefined, isArchived: query.archived ?? false },
      cursor,
      limit + 1,
    );
    return this.toPage(rows, limit);
  }

  async searchNotifications(userId: string, q: string, query: { cursor?: string; limit?: number }): Promise<NotificationPage> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.groupRepo.search(userId, q, cursor, limit + 1);
    return this.toPage(rows, limit);
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.groupRepo.countUnread(userId);
  }

  async markRead(userId: string, groupId: string): Promise<NotificationGroupDto> {
    const updated = await this.groupRepo.markRead(userId, groupId);
    if (!updated) {
      throw ApiError.notFound('Notification not found');
    }
    const actorsById = await this.hydrateActors(updated.sampleActorIds.map((id) => id.toString()));
    this.dispatcher.dispatchUnreadCount(userId, await this.groupRepo.countUnread(userId));
    return toNotificationGroupDto(updated, actorsById);
  }

  async markAllRead(userId: string): Promise<number> {
    const modified = await this.groupRepo.markAllRead(userId);
    this.dispatcher.dispatchUnreadCount(userId, await this.groupRepo.countUnread(userId));
    return modified;
  }

  async setArchived(userId: string, groupId: string, isArchived: boolean): Promise<NotificationGroupDto> {
    const updated = await this.groupRepo.setArchived(userId, groupId, isArchived);
    if (!updated) {
      throw ApiError.notFound('Notification not found');
    }
    const actorsById = await this.hydrateActors(updated.sampleActorIds.map((id) => id.toString()));
    return toNotificationGroupDto(updated, actorsById);
  }

  async deleteNotification(userId: string, groupId: string): Promise<void> {
    const existing = await this.groupRepo.findById(groupId);
    if (!existing || existing.recipientId.toString() !== userId) {
      throw ApiError.notFound('Notification not found');
    }
    await this.notificationRepo.deleteByGroup(groupId);
    await this.groupRepo.deleteForRecipient(userId, groupId);
  }

  private async toPage(
    rows: Awaited<ReturnType<INotificationGroupRepository['listForRecipient']>>,
    limit: number,
  ): Promise<NotificationPage> {
    const { items, nextCursor, hasMore } = buildCursorPage(
      rows,
      limit,
      (row) => row.lastEventAt.getTime(),
      (row) => row.id as string,
    );
    const actorIds = items.flatMap((row) => row.sampleActorIds.map((id) => id.toString()));
    const actorsById = await this.hydrateActors(actorIds);
    return {
      items: items.map((row) => toNotificationGroupDto(row, actorsById)),
      nextCursor,
      hasMore,
    };
  }

  private async hydrateActors(actorIds: string[]): Promise<Map<string, DesignerSummary>> {
    if (actorIds.length === 0) {
      return new Map<string, DesignerSummary>();
    }
    return enrichDesigners(actorIds, this.profileRepo, this.userRepo);
  }
}

export const notificationService = new NotificationService();
