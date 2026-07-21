import type { NotificationCategory } from '@models/notification.model';
import type { INotificationPreferenceRepository } from '@interfaces/notification-preference-repository.interface';
import { notificationPreferenceRepository } from '@repositories/notification-preference.repository';

export interface PreferenceDto {
  mutedCategories: NotificationCategory[];
  realtimeEnabled: boolean;
}

export class PreferenceService {
  constructor(private readonly preferenceRepo: INotificationPreferenceRepository = notificationPreferenceRepository) {}

  async getPreferences(userId: string): Promise<PreferenceDto> {
    const pref = await this.preferenceRepo.getOrCreate(userId);
    return { mutedCategories: pref.mutedCategories, realtimeEnabled: pref.realtimeEnabled };
  }

  async updateMutedCategories(userId: string, mutedCategories: NotificationCategory[]): Promise<PreferenceDto> {
    const pref = await this.preferenceRepo.setMutedCategories(userId, mutedCategories);
    return { mutedCategories: pref.mutedCategories, realtimeEnabled: pref.realtimeEnabled };
  }

  async updateRealtimeEnabled(userId: string, enabled: boolean): Promise<PreferenceDto> {
    const pref = await this.preferenceRepo.setRealtimeEnabled(userId, enabled);
    return { mutedCategories: pref.mutedCategories, realtimeEnabled: pref.realtimeEnabled };
  }

  /** Used by NotificationService before it writes anything — a muted category short-circuits the whole notify(). */
  async isCategoryMuted(userId: string, category: NotificationCategory): Promise<boolean> {
    const pref = await this.preferenceRepo.findByUser(userId);
    return pref?.mutedCategories.includes(category) ?? false;
  }

  async isRealtimeEnabled(userId: string): Promise<boolean> {
    const pref = await this.preferenceRepo.findByUser(userId);
    return pref?.realtimeEnabled ?? true;
  }
}

export const preferenceService = new PreferenceService();
