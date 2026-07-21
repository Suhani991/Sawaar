import { describe, it, expect, vi } from 'vitest';
import { PreferenceService } from '@services/notifications/preference.service';
import type { INotificationPreferenceRepository } from '@interfaces/notification-preference-repository.interface';

function createMockRepo(overrides: Partial<INotificationPreferenceRepository> = {}): INotificationPreferenceRepository {
  return {
    findByUser: vi.fn().mockResolvedValue(null),
    getOrCreate: vi.fn().mockResolvedValue({ mutedCategories: [], realtimeEnabled: true }),
    setMutedCategories: vi.fn(),
    setRealtimeEnabled: vi.fn(),
    ...overrides,
  } as unknown as INotificationPreferenceRepository;
}

describe('PreferenceService', () => {
  it('treats a user with no preference row yet as fully unmuted with realtime on', async () => {
    const service = new PreferenceService(createMockRepo());
    expect(await service.isCategoryMuted('user-1', 'feed')).toBe(false);
    expect(await service.isRealtimeEnabled('user-1')).toBe(true);
  });

  it('reports a category muted once it is in mutedCategories', async () => {
    const repo = createMockRepo({
      findByUser: vi.fn().mockResolvedValue({ mutedCategories: ['messaging'], realtimeEnabled: true }),
    });
    const service = new PreferenceService(repo);
    expect(await service.isCategoryMuted('user-1', 'messaging')).toBe(true);
    expect(await service.isCategoryMuted('user-1', 'feed')).toBe(false);
  });

  it('respects realtimeEnabled: false independent of muted categories', async () => {
    const repo = createMockRepo({
      findByUser: vi.fn().mockResolvedValue({ mutedCategories: [], realtimeEnabled: false }),
    });
    const service = new PreferenceService(repo);
    expect(await service.isRealtimeEnabled('user-1')).toBe(false);
  });
});
