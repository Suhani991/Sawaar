import type { Types } from 'mongoose';
import type { NotificationGroupDocument } from '@models/notification-group.model';
import type { NotificationCategory, NotificationType, NotificationPriority } from '@models/notification.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface IncrementGroupInput {
  recipientId: Types.ObjectId;
  groupKey: string;
  category: NotificationCategory;
  type: NotificationType;
  priority: NotificationPriority;
  actorId: Types.ObjectId | null;
}

export interface GroupSummaryUpdate {
  title: string;
  body: string;
  link: string | null;
  metadata: Record<string, unknown>;
}

export interface ListGroupsFilter {
  category?: NotificationCategory;
  isRead?: boolean;
  isArchived?: boolean;
}

export interface INotificationGroupRepository {
  /** Upsert-and-bump — creates the bucket on first event, increments `count`/prepends the actor/resets `isRead` on repeats. Returns the doc so the caller can compute a count-aware summary. */
  incrementAndTouch(input: IncrementGroupInput): Promise<NotificationGroupDocument>;
  updateSummary(id: string, update: GroupSummaryUpdate): Promise<NotificationGroupDocument | null>;
  findById(id: string): Promise<NotificationGroupDocument | null>;
  listForRecipient(
    recipientId: string,
    filter: ListGroupsFilter,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<NotificationGroupDocument[]>;
  search(
    recipientId: string,
    query: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<NotificationGroupDocument[]>;
  countUnread(recipientId: string): Promise<number>;
  markRead(recipientId: string, id: string): Promise<NotificationGroupDocument | null>;
  markAllRead(recipientId: string): Promise<number>;
  setArchived(recipientId: string, id: string, isArchived: boolean): Promise<NotificationGroupDocument | null>;
  deleteForRecipient(recipientId: string, id: string): Promise<NotificationGroupDocument | null>;
}
