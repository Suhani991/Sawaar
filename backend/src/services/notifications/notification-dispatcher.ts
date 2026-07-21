import type { IRealtimeEmitter } from '@interfaces/realtime-emitter.interface';
import { socketEmitter } from '@socket/emitter';
import { SERVER_EVENTS } from '@socket/events';
import type { NotificationGroupDto } from '@services/notifications/dto';

/**
 * The realtime push side of the notification lifecycle — separated from
 * `NotificationService` so the "what happened" (persistence/grouping) and
 * "how it reaches the user right now" (transport) stay independent, mirroring
 * the `IRealtimeEmitter` seam every messaging service already depends on.
 */
export class NotificationDispatcher {
  constructor(private readonly emitter: IRealtimeEmitter = socketEmitter) {}

  dispatchCreated(recipientId: string, group: NotificationGroupDto, unreadCount: number): void {
    this.emitter.emitToUser(recipientId, SERVER_EVENTS.NOTIFICATION_CREATED, group);
    this.emitter.emitToUser(recipientId, SERVER_EVENTS.UNREAD_COUNT_UPDATED, { unreadCount });
  }

  dispatchUnreadCount(recipientId: string, unreadCount: number): void {
    this.emitter.emitToUser(recipientId, SERVER_EVENTS.UNREAD_COUNT_UPDATED, { unreadCount });
  }
}

export const notificationDispatcher = new NotificationDispatcher();
