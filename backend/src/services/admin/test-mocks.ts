import { vi } from 'vitest';
import { Types } from 'mongoose';
import type { IAdminAuditLogRepository } from '@interfaces/admin-audit-log-repository.interface';
import type { IModerationActionRepository } from '@interfaces/moderation-action-repository.interface';
import type { IPlatformConfigurationRepository } from '@interfaces/platform-configuration-repository.interface';
import type { ICommentRepository } from '@interfaces/comment-repository.interface';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { IReportRepository } from '@interfaces/report-repository.interface';
import type { ITrendScoreRepository } from '@interfaces/trend-score-repository.interface';
import type { IJobRecommendationRepository } from '@interfaces/job-recommendation-repository.interface';
import type { IMentorHistoryRepository } from '@interfaces/mentor-repository.interface';
import type { IMessageRepository } from '@interfaces/message-repository.interface';
import type { INotificationRepository } from '@interfaces/notification-repository.interface';
import type { AdminAuditLogDocument } from '@models/admin-audit-log.model';
import type { ModerationActionDocument } from '@models/moderation-action.model';
import type { PlatformConfigurationDocument } from '@models/platform-configuration.model';
import type { ReportDocument } from '@models/report.model';
import type { UserDocument } from '@models/user.model';

export {
  createMockUserRepo,
  createMockProjectRepo,
  createMockPostRepo,
  createMockJobRepo,
  createMockJobApplicationRepo,
  createMockAiAnalysisRepo,
} from '@services/analytics/test-mocks';

export function oid(): Types.ObjectId {
  return new Types.ObjectId();
}

export function createMockAuditLogRepo(overrides: Partial<IAdminAuditLogRepository> = {}): IAdminAuditLogRepository {
  return {
    create: vi.fn(),
    list: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

export function createMockModerationActionRepo(
  overrides: Partial<IModerationActionRepository> = {},
): IModerationActionRepository {
  return {
    create: vi.fn(),
    listByTarget: vi.fn().mockResolvedValue([]),
    listRecent: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

export function createMockConfigurationRepo(
  overrides: Partial<IPlatformConfigurationRepository> = {},
): IPlatformConfigurationRepository {
  return {
    find: vi.fn().mockResolvedValue(null),
    update: vi.fn(),
    ...overrides,
  };
}

export function createMockCommentRepo(overrides: Partial<ICommentRepository> = {}): ICommentRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateText: vi.fn(),
    deleteById: vi.fn(),
    listTopLevel: vi.fn().mockResolvedValue([]),
    listReplies: vi.fn().mockResolvedValue([]),
    incrementLikesCount: vi.fn(),
    incrementRepliesCount: vi.fn(),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

export function createMockCollaborationRepo(
  overrides: Partial<ICollaborationRepository> = {},
): ICollaborationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    setStatus: vi.fn(),
    incrementCount: vi.fn(),
    listByOwner: vi.fn(),
    listByIds: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    listPublic: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    getTopRequiredSkills: vi.fn().mockResolvedValue([]),
    recommendForSkills: vi.fn().mockResolvedValue([]),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockReportRepo(overrides: Partial<IReportRepository> = {}): IReportRepository {
  return {
    create: vi.fn(),
    existsByReporterAndTarget: vi.fn().mockResolvedValue(false),
    findById: vi.fn().mockResolvedValue(null),
    list: vi.fn().mockResolvedValue([]),
    setStatus: vi.fn().mockResolvedValue(null),
    countByStatus: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockTrendScoreRepo(overrides: Partial<ITrendScoreRepository> = {}): ITrendScoreRepository {
  return {
    upsertByOwner: vi.fn(),
    findByOwner: vi.fn().mockResolvedValue(null),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockJobRecommendationRepo(
  overrides: Partial<IJobRecommendationRepository> = {},
): IJobRecommendationRepository {
  return {
    upsert: vi.fn(),
    findById: vi.fn(),
    existsFreshByJob: vi.fn().mockResolvedValue(false),
    countFreshByJobs: vi.fn().mockResolvedValue(0),
    listByJob: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    listByDesigner: vi.fn().mockResolvedValue([]),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockMentorHistoryRepo(
  overrides: Partial<IMentorHistoryRepository> = {},
): IMentorHistoryRepository {
  return {
    append: vi.fn(),
    listByConversation: vi.fn().mockResolvedValue([]),
    listRecentByConversation: vi.fn().mockResolvedValue([]),
    deleteByConversation: vi.fn(),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockMessageRepo(overrides: Partial<IMessageRepository> = {}): IMessageRepository {
  return {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue(null),
    findByIds: vi.fn().mockResolvedValue([]),
    listByConversation: vi.fn().mockResolvedValue([]),
    search: vi.fn().mockResolvedValue([]),
    editText: vi.fn(),
    softDelete: vi.fn(),
    incrementCount: vi.fn(),
    countSince: vi.fn().mockResolvedValue(0),
    deleteByConversation: vi.fn(),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockNotificationRepo(overrides: Partial<INotificationRepository> = {}): INotificationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    listByGroup: vi.fn().mockResolvedValue([]),
    deleteByGroup: vi.fn(),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function makeUser(overrides: Partial<UserDocument> = {}): UserDocument {
  const _id = (overrides._id as Types.ObjectId) ?? oid();
  return {
    _id,
    id: _id.toString(),
    name: 'Ada Lovelace',
    username: 'ada_lovelace',
    email: 'ada@example.com',
    role: 'designer',
    isVerified: false,
    isSuspended: false,
    suspendedReason: null,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as UserDocument;
}

export function makeAuditLog(overrides: Partial<AdminAuditLogDocument> = {}): AdminAuditLogDocument {
  const _id = (overrides._id as Types.ObjectId) ?? oid();
  return {
    _id,
    id: _id.toString(),
    adminId: oid(),
    action: 'user_suspended',
    entityType: 'user',
    entityId: oid(),
    previousValue: null,
    newValue: null,
    ipAddress: '127.0.0.1',
    createdAt: new Date(),
    ...overrides,
  } as unknown as AdminAuditLogDocument;
}

export function makeModerationAction(overrides: Partial<ModerationActionDocument> = {}): ModerationActionDocument {
  const _id = (overrides._id as Types.ObjectId) ?? oid();
  return {
    _id,
    id: _id.toString(),
    moderatorId: oid(),
    targetType: 'post',
    targetId: oid(),
    action: 'hide',
    reportId: null,
    note: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as ModerationActionDocument;
}

export function makeConfiguration(overrides: Partial<PlatformConfigurationDocument> = {}): PlatformConfigurationDocument {
  const _id = (overrides._id as Types.ObjectId) ?? oid();
  return {
    _id,
    id: _id.toString(),
    scope: 'platform',
    maintenanceMode: false,
    maintenanceMessage: null,
    featuredDesignerIds: [],
    featuredPortfolioProjectIds: [],
    trendingCategoryOverrides: [],
    homepageConfig: {
      heroHeadline: 'Where Fashion Talent Meets Opportunity',
      heroSubheadline: 'Discover designers, portfolios, and jobs shaping the industry.',
      showTrending: true,
      showFeaturedDesigners: true,
    },
    aiFeatureToggles: { styleSense: true, trendPulse: true, talentMatch: true, styleMentor: true },
    updatedBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as PlatformConfigurationDocument;
}

export function makeReport(overrides: Partial<ReportDocument> = {}): ReportDocument {
  const _id = (overrides._id as Types.ObjectId) ?? oid();
  return {
    _id,
    id: _id.toString(),
    reporterId: oid(),
    targetType: 'post',
    targetId: oid(),
    reason: 'spam',
    details: null,
    status: 'open',
    resolvedBy: null,
    resolutionNote: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as ReportDocument;
}
