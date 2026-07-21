import type { NotificationGroupDocument } from '@models/notification-group.model';
import type { NotificationCategory, NotificationPriority, NotificationType } from '@models/notification.model';
import { UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';

export interface NotificationGroupDto {
  id: string;
  category: NotificationCategory;
  type: NotificationType;
  priority: NotificationPriority;
  count: number;
  sampleActors: DesignerSummary[];
  title: string;
  body: string;
  link: string | null;
  metadata: Record<string, unknown>;
  isRead: boolean;
  isArchived: boolean;
  lastEventAt: Date;
  createdAt: Date;
}

export function toNotificationGroupDto(
  doc: NotificationGroupDocument,
  actorsById: Map<string, DesignerSummary>,
): NotificationGroupDto {
  return {
    id: doc.id as string,
    category: doc.category,
    type: doc.type,
    priority: doc.priority,
    count: doc.count,
    sampleActors: doc.sampleActorIds.map((id) => actorsById.get(id.toString()) ?? UNKNOWN_DESIGNER),
    title: doc.title,
    body: doc.body,
    link: doc.link,
    metadata: doc.metadata,
    isRead: doc.isRead,
    isArchived: doc.isArchived,
    lastEventAt: doc.lastEventAt,
    createdAt: doc.createdAt,
  };
}
