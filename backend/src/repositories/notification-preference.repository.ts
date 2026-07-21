import {
  NotificationPreferenceModel,
  type NotificationPreferenceDocument,
} from '@models/notification-preference.model';
import type { NotificationCategory } from '@models/notification.model';
import type { INotificationPreferenceRepository } from '@interfaces/notification-preference-repository.interface';

export class NotificationPreferenceRepository implements INotificationPreferenceRepository {
  async findByUser(userId: string): Promise<NotificationPreferenceDocument | null> {
    return NotificationPreferenceModel.findOne({ userId });
  }

  async getOrCreate(userId: string): Promise<NotificationPreferenceDocument> {
    return NotificationPreferenceModel.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId, mutedCategories: [], realtimeEnabled: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  async setMutedCategories(
    userId: string,
    mutedCategories: NotificationCategory[],
  ): Promise<NotificationPreferenceDocument> {
    return NotificationPreferenceModel.findOneAndUpdate(
      { userId },
      { $set: { mutedCategories }, $setOnInsert: { userId } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  async setRealtimeEnabled(userId: string, enabled: boolean): Promise<NotificationPreferenceDocument> {
    return NotificationPreferenceModel.findOneAndUpdate(
      { userId },
      { $set: { realtimeEnabled: enabled }, $setOnInsert: { userId } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
}

export const notificationPreferenceRepository = new NotificationPreferenceRepository();
