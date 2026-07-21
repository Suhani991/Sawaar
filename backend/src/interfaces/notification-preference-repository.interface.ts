import type { NotificationPreferenceDocument } from '@models/notification-preference.model';
import type { NotificationCategory } from '@models/notification.model';

export interface INotificationPreferenceRepository {
  findByUser(userId: string): Promise<NotificationPreferenceDocument | null>;
  /** Creates the row with defaults on first access — every user implicitly has one. */
  getOrCreate(userId: string): Promise<NotificationPreferenceDocument>;
  setMutedCategories(userId: string, mutedCategories: NotificationCategory[]): Promise<NotificationPreferenceDocument>;
  setRealtimeEnabled(userId: string, enabled: boolean): Promise<NotificationPreferenceDocument>;
}
