import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { NotificationService } from '@services/notification.service';
import { PreferenceService } from '@services/notifications/preference.service';
import { NotificationDispatcher } from '@services/notifications/notification-dispatcher';
import { likeReceivedIntent, welcomeIntent } from '@services/notifications/notification-factory';
import type { INotificationGroupRepository } from '@interfaces/notification-group-repository.interface';
import type { INotificationRepository } from '@interfaces/notification-repository.interface';
import type { INotificationDeliveryRepository } from '@interfaces/notification-delivery-repository.interface';
import type { INotificationPreferenceRepository } from '@interfaces/notification-preference-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IRealtimeEmitter } from '@interfaces/realtime-emitter.interface';
import type { NotificationGroupDocument } from '@models/notification-group.model';

function oid(): string {
  return new Types.ObjectId().toString();
}

function fakeGroup(overrides: Partial<NotificationGroupDocument> = {}): NotificationGroupDocument {
  return {
    id: oid(),
    _id: new Types.ObjectId(),
    recipientId: new Types.ObjectId(),
    groupKey: 'feed:like:post:1',
    category: 'feed',
    type: 'like_received',
    priority: 'low',
    count: 1,
    sampleActorIds: [],
    title: 'Notification',
    body: '',
    link: null,
    metadata: {},
    isRead: false,
    readAt: null,
    isArchived: false,
    archivedAt: null,
    lastEventAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as NotificationGroupDocument;
}

function createMockGroupRepo(overrides: Partial<INotificationGroupRepository> = {}): INotificationGroupRepository {
  return {
    incrementAndTouch: vi.fn().mockResolvedValue(fakeGroup()),
    updateSummary: vi.fn().mockImplementation(async (id: string, update) => fakeGroup({ id, ...update })),
    findById: vi.fn().mockResolvedValue(fakeGroup()),
    listForRecipient: vi.fn().mockResolvedValue([]),
    search: vi.fn().mockResolvedValue([]),
    countUnread: vi.fn().mockResolvedValue(0),
    markRead: vi.fn().mockResolvedValue(fakeGroup({ isRead: true })),
    markAllRead: vi.fn().mockResolvedValue(0),
    setArchived: vi.fn().mockResolvedValue(fakeGroup({ isArchived: true })),
    deleteForRecipient: vi.fn().mockResolvedValue(fakeGroup()),
    ...overrides,
  };
}

function createMockNotificationRepo(overrides: Partial<INotificationRepository> = {}): INotificationRepository {
  return {
    create: vi.fn().mockResolvedValue({ id: oid(), _id: new Types.ObjectId() }),
    findById: vi.fn(),
    listByGroup: vi.fn().mockResolvedValue([]),
    deleteByGroup: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as INotificationRepository;
}

function createMockDeliveryRepo(overrides: Partial<INotificationDeliveryRepository> = {}): INotificationDeliveryRepository {
  return {
    create: vi.fn().mockResolvedValue({ id: oid() }),
    markStatus: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as INotificationDeliveryRepository;
}

function createMockPreferenceRepo(
  overrides: Partial<INotificationPreferenceRepository> = {},
): INotificationPreferenceRepository {
  return {
    findByUser: vi.fn().mockResolvedValue(null),
    getOrCreate: vi.fn(),
    setMutedCategories: vi.fn(),
    setRealtimeEnabled: vi.fn(),
    ...overrides,
  };
}

function createMockProfileRepo(overrides: Partial<IProfileRepository> = {}): IProfileRepository {
  return {
    create: vi.fn(),
    findByUserId: vi.fn(),
    updateByUserId: vi.fn(),
    deleteByUserId: vi.fn(),
    setPhoto: vi.fn(),
    setCover: vi.fn(),
    incrementPortfolioProjectsCount: vi.fn(),
    incrementFollowersCount: vi.fn(),
    incrementFollowingCount: vi.fn(),
    search: vi.fn(),
    findCandidatesBySkills: vi.fn(),
    findByUserIds: vi.fn().mockResolvedValue([]),
    searchDesignersAdvanced: vi.fn().mockResolvedValue([]),
    getSkillDistribution: vi.fn().mockResolvedValue([]),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByEmailWithSecrets: vi.fn(),
    findByEmail: vi.fn(),
    findByUsername: vi.fn(),
    findByIds: vi.fn().mockResolvedValue([]),
    setRefreshTokenHash: vi.fn(),
    findByRefreshTokenHash: vi.fn(),
    setPasswordResetToken: vi.fn(),
    findByPasswordResetTokenHash: vi.fn(),
    clearPasswordResetToken: vi.fn(),
    updatePasswordHash: vi.fn(),
    setEmailVerificationToken: vi.fn(),
    findByEmailVerificationTokenHash: vi.fn(),
    markEmailVerified: vi.fn(),
    updateLastLoginAt: vi.fn(),
    countCreatedBetween: vi.fn().mockResolvedValue(0),
    listAdmin: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    setSuspended: vi.fn().mockResolvedValue(null),
    setRole: vi.fn().mockResolvedValue(null),
    setVerified: vi.fn().mockResolvedValue(null),
    deleteById: vi.fn().mockResolvedValue(undefined),
    count: vi.fn().mockResolvedValue(0),
    countActiveSince: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockEmitter(overrides: Partial<IRealtimeEmitter> = {}): IRealtimeEmitter {
  return {
    emitToUser: vi.fn(),
    emitToUsers: vi.fn(),
    emitToConversation: vi.fn(),
    ...overrides,
  };
}

describe('NotificationService.notify', () => {
  it('never notifies a user about their own action', async () => {
    const groupRepo = createMockGroupRepo();
    const prefs = new PreferenceService(createMockPreferenceRepo());
    const service = new NotificationService(
      groupRepo,
      createMockNotificationRepo(),
      createMockDeliveryRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      prefs,
    );

    const userId = oid();
    await service.notify(userId, userId, welcomeIntent());

    expect(groupRepo.incrementAndTouch).not.toHaveBeenCalled();
  });

  it('skips entirely when the category is muted', async () => {
    const groupRepo = createMockGroupRepo();
    const prefRepo = createMockPreferenceRepo({
      findByUser: vi.fn().mockResolvedValue({ mutedCategories: ['feed'], realtimeEnabled: true }),
    });
    const service = new NotificationService(
      groupRepo,
      createMockNotificationRepo(),
      createMockDeliveryRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      new PreferenceService(prefRepo),
    );

    await service.notify(oid(), oid(), likeReceivedIntent('Aria', 'post', 'post-1'));

    expect(groupRepo.incrementAndTouch).not.toHaveBeenCalled();
  });

  it('persists, groups, and dispatches over the socket when unmuted and realtime-enabled', async () => {
    const recipientId = oid();
    const groupDoc = fakeGroup({ count: 3, sampleActorIds: [new Types.ObjectId()] });
    const groupRepo = createMockGroupRepo({
      incrementAndTouch: vi.fn().mockResolvedValue(groupDoc),
      updateSummary: vi.fn().mockResolvedValue(groupDoc),
      countUnread: vi.fn().mockResolvedValue(5),
    });
    const deliveryRepo = createMockDeliveryRepo();
    const emitter = createMockEmitter();
    const dispatcher = new NotificationDispatcher(emitter);
    const service = new NotificationService(
      groupRepo,
      createMockNotificationRepo(),
      deliveryRepo,
      createMockProfileRepo(),
      createMockUserRepo(),
      new PreferenceService(createMockPreferenceRepo()),
      dispatcher,
    );

    await service.notify(recipientId, oid(), likeReceivedIntent('Aria', 'post', 'post-1'));

    expect(groupRepo.incrementAndTouch).toHaveBeenCalledTimes(1);
    expect(emitter.emitToUser).toHaveBeenCalledWith(recipientId, 'notificationCreated', expect.any(Object));
    expect(emitter.emitToUser).toHaveBeenCalledWith(recipientId, 'unreadCountUpdated', { unreadCount: 5 });
    expect(deliveryRepo.markStatus).toHaveBeenCalledWith(expect.any(String), 'socket', 'delivered');
  });

  it('marks delivery as skipped and never dispatches when realtime is disabled', async () => {
    const prefRepo = createMockPreferenceRepo({
      findByUser: vi.fn().mockResolvedValue({ mutedCategories: [], realtimeEnabled: false }),
    });
    const deliveryRepo = createMockDeliveryRepo();
    const emitter = createMockEmitter();
    const service = new NotificationService(
      createMockGroupRepo(),
      createMockNotificationRepo(),
      deliveryRepo,
      createMockProfileRepo(),
      createMockUserRepo(),
      new PreferenceService(prefRepo),
      new NotificationDispatcher(emitter),
    );

    await service.notify(oid(), oid(), welcomeIntent());

    expect(emitter.emitToUser).not.toHaveBeenCalled();
    expect(deliveryRepo.create).toHaveBeenCalledWith(expect.objectContaining({ status: 'skipped' }));
  });

  it('never throws — a broken dependency is swallowed and logged', async () => {
    const groupRepo = createMockGroupRepo({
      incrementAndTouch: vi.fn().mockRejectedValue(new Error('db down')),
    });
    const service = new NotificationService(
      groupRepo,
      createMockNotificationRepo(),
      createMockDeliveryRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      new PreferenceService(createMockPreferenceRepo()),
    );

    await expect(service.notify(oid(), oid(), welcomeIntent())).resolves.toBeUndefined();
  });
});

describe('NotificationService read/write API', () => {
  it('markRead delegates to the repo and republishes the unread count', async () => {
    const groupRepo = createMockGroupRepo({ countUnread: vi.fn().mockResolvedValue(2) });
    const emitter = createMockEmitter();
    const service = new NotificationService(
      groupRepo,
      createMockNotificationRepo(),
      createMockDeliveryRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      new PreferenceService(createMockPreferenceRepo()),
      new NotificationDispatcher(emitter),
    );

    const userId = oid();
    const dto = await service.markRead(userId, 'group-1');

    expect(dto.isRead).toBe(true);
    expect(emitter.emitToUser).toHaveBeenCalledWith(userId, 'unreadCountUpdated', { unreadCount: 2 });
  });

  it('markRead throws 404 when the group does not belong to this user', async () => {
    const groupRepo = createMockGroupRepo({ markRead: vi.fn().mockResolvedValue(null) });
    const service = new NotificationService(
      groupRepo,
      createMockNotificationRepo(),
      createMockDeliveryRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      new PreferenceService(createMockPreferenceRepo()),
    );

    await expect(service.markRead(oid(), 'group-1')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('deleteNotification refuses to delete a group owned by someone else', async () => {
    const otherUsersGroup = fakeGroup({ recipientId: new Types.ObjectId() });
    const groupRepo = createMockGroupRepo({ findById: vi.fn().mockResolvedValue(otherUsersGroup) });
    const notificationRepo = createMockNotificationRepo();
    const service = new NotificationService(
      groupRepo,
      notificationRepo,
      createMockDeliveryRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      new PreferenceService(createMockPreferenceRepo()),
    );

    await expect(service.deleteNotification(oid(), 'group-1')).rejects.toMatchObject({ statusCode: 404 });
    expect(notificationRepo.deleteByGroup).not.toHaveBeenCalled();
  });
});
