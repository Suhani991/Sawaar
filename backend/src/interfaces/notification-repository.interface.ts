import type { Types } from 'mongoose';
import type { NotificationDocument, NotificationCategory, NotificationType, NotificationPriority } from '@models/notification.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreateNotificationInput {
  recipientId: Types.ObjectId;
  actorId: Types.ObjectId | null;
  category: NotificationCategory;
  type: NotificationType;
  priority: NotificationPriority;
  groupId: Types.ObjectId;
  title: string;
  body: string;
  link: string | null;
  metadata: Record<string, unknown>;
}

export interface INotificationRepository {
  create(input: CreateNotificationInput): Promise<NotificationDocument>;
  findById(id: string): Promise<NotificationDocument | null>;
  /** Raw events folded into one group — group-detail drill-down. */
  listByGroup(groupId: string, cursor: CursorPayload | null, fetchLimit: number): Promise<NotificationDocument[]>;
  deleteByGroup(groupId: string): Promise<void>;
  /** Sprint 16 (Admin Panel) — dashboard KPI: total notifications sent platform-wide. */
  countAll(): Promise<number>;
}
