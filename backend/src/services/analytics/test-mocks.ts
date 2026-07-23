import { vi } from 'vitest';
import { Types } from 'mongoose';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IPostRepository } from '@interfaces/post-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IJobApplicationRepository } from '@interfaces/job-application-repository.interface';
import type { ICollaborationInvitationRepository } from '@interfaces/collaboration-invitation-repository.interface';
import type { ISearchHistoryRepository } from '@interfaces/search-history-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { IPortfolioMetricsRepository } from '@interfaces/portfolio-metrics-repository.interface';
import type { IRecruiterMetricsRepository } from '@interfaces/recruiter-metrics-repository.interface';
import type { ICommunityMetricsRepository } from '@interfaces/community-metrics-repository.interface';
import type { IAnalyticsSnapshotRepository } from '@interfaces/analytics-snapshot-repository.interface';
import type { ITrendHistoryRepository } from '@interfaces/trend-history-repository.interface';
import type { ISearchAnalyticsRepository } from '@interfaces/search-analytics-repository.interface';
import type { PortfolioMetricsDocument } from '@models/portfolio-metrics.model';
import type { RecruiterMetricsDocument } from '@models/recruiter-metrics.model';
import type { CommunityMetricsDocument } from '@models/community-metrics.model';
import type { AnalyticsSnapshotDocument } from '@models/analytics-snapshot.model';

/** Shared mock factories + document builders for the Sprint 15 Analytics service specs. */

export function oid(): Types.ObjectId {
  return new Types.ObjectId();
}

const EMPTY_APPLICATION_STATUS_BREAKDOWN = {
  applied: 0,
  under_review: 0,
  shortlisted: 0,
  interview_scheduled: 0,
  offer_extended: 0,
  accepted: 0,
  rejected: 0,
};

export function createMockProfileRepo(overrides: Partial<IProfileRepository> = {}): IProfileRepository {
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

export function createMockProjectRepo(
  overrides: Partial<IPortfolioProjectRepository> = {},
): IPortfolioProjectRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    incrementMediaCount: vi.fn(),
    incrementEngagementCount: vi.fn(),
    setThumbnail: vi.fn(),
    updateAggregateAiTags: vi.fn(),
    updateLatestTrendScore: vi.fn(),
    listByOwner: vi.fn(),
    listPublic: vi.fn(),
    findAllByOwner: vi.fn().mockResolvedValue([]),
    searchAdvanced: vi.fn().mockResolvedValue([]),
    listTrending: vi.fn().mockResolvedValue([]),
    getCategoryDistribution: vi.fn().mockResolvedValue([]),
    getTopOwners: vi.fn().mockResolvedValue([]),
    sumEngagementByOwner: vi.fn().mockResolvedValue({ views: 0, likes: 0, comments: 0, bookmarks: 0 }),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

export function createMockPostRepo(overrides: Partial<IPostRepository> = {}): IPostRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    listByAuthor: vi.fn().mockResolvedValue([]),
    listLatest: vi.fn().mockResolvedValue([]),
    listByAuthors: vi.fn().mockResolvedValue([]),
    listTrending: vi.fn().mockResolvedValue([]),
    listByHashtagOverlap: vi.fn().mockResolvedValue([]),
    listEditorsPicks: vi.fn().mockResolvedValue([]),
    search: vi.fn().mockResolvedValue([]),
    incrementCount: vi.fn(),
    setTrendingScore: vi.fn(),
    setEditorsPick: vi.fn(),
    getTopAuthors: vi.fn().mockResolvedValue([]),
    sumEngagementByAuthor: vi
      .fn()
      .mockResolvedValue({ views: 0, likes: 0, comments: 0, bookmarks: 0, shares: 0 }),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockJobRepo(overrides: Partial<IJobRepository> = {}): IJobRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    listByRecruiter: vi.fn(),
    listAllByRecruiter: vi.fn().mockResolvedValue([]),
    listPublic: vi.fn(),
    incrementCount: vi.fn(),
    setStatus: vi.fn(),
    listAdmin: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    count: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockJobApplicationRepo(
  overrides: Partial<IJobApplicationRepository> = {},
): IJobApplicationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByJobAndDesigner: vi.fn(),
    updateStatus: vi.fn(),
    deleteById: vi.fn(),
    listByDesigner: vi.fn().mockResolvedValue([]),
    listByJob: vi.fn().mockResolvedValue([]),
    countByJob: vi.fn().mockResolvedValue(0),
    countByDesigner: vi.fn().mockResolvedValue(0),
    countByStatusForDesigner: vi.fn().mockResolvedValue({ ...EMPTY_APPLICATION_STATUS_BREAKDOWN }),
    countAll: vi.fn().mockResolvedValue(0),
    listByJobIds: vi.fn().mockResolvedValue([]),
    countByJobIds: vi.fn().mockResolvedValue(0),
    countByJobIdsAndStatus: vi.fn().mockResolvedValue(0),
    countByStatusForJobs: vi.fn().mockResolvedValue({ ...EMPTY_APPLICATION_STATUS_BREAKDOWN }),
    topApplicantsForJobs: vi.fn().mockResolvedValue([]),
    averageMatchScoreForJobs: vi.fn().mockResolvedValue(null),
    ...overrides,
  };
}

export function createMockCollaborationInvitationRepo(
  overrides: Partial<ICollaborationInvitationRepository> = {},
): ICollaborationInvitationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    existsPending: vi.fn(),
    setStatus: vi.fn(),
    listByCollaboration: vi.fn().mockResolvedValue([]),
    listByInvitee: vi.fn().mockResolvedValue([]),
    countByInvitee: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockSearchHistoryRepo(
  overrides: Partial<ISearchHistoryRepository> = {},
): ISearchHistoryRepository {
  return {
    recordSearch: vi.fn(),
    recordView: vi.fn(),
    listRecentSearches: vi.fn().mockResolvedValue([]),
    listRecentlyViewed: vi.fn().mockResolvedValue([]),
    deleteById: vi.fn(),
    clearForUser: vi.fn(),
    countViewsByViewerRole: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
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

export function createMockAiAnalysisRepo(overrides: Partial<IAIAnalysisRepository> = {}): IAIAnalysisRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByMediaId: vi.fn(),
    findByMediaIds: vi.fn().mockResolvedValue([]),
    markCompleted: vi.fn(),
    markFailed: vi.fn(),
    findCompletedByOwner: vi.fn().mockResolvedValue([]),
    deleteByMediaId: vi.fn(),
    getFieldDistribution: vi.fn().mockResolvedValue([]),
    countByStatus: vi.fn().mockResolvedValue(0),
    listRecentByStatus: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

export function createMockPortfolioMetricsRepo(
  overrides: Partial<IPortfolioMetricsRepository> = {},
): IPortfolioMetricsRepository {
  return {
    findByOwner: vi.fn().mockResolvedValue(null),
    upsert: vi.fn(),
    ...overrides,
  };
}

export function createMockRecruiterMetricsRepo(
  overrides: Partial<IRecruiterMetricsRepository> = {},
): IRecruiterMetricsRepository {
  return {
    findByRecruiter: vi.fn().mockResolvedValue(null),
    upsert: vi.fn(),
    ...overrides,
  };
}

export function createMockCommunityMetricsRepo(
  overrides: Partial<ICommunityMetricsRepository> = {},
): ICommunityMetricsRepository {
  return {
    find: vi.fn().mockResolvedValue(null),
    upsert: vi.fn(),
    ...overrides,
  };
}

export function createMockSnapshotRepo(
  overrides: Partial<IAnalyticsSnapshotRepository> = {},
): IAnalyticsSnapshotRepository {
  return {
    upsert: vi.fn(),
    findOne: vi.fn().mockResolvedValue(null),
    listTrailing: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

export function createMockTrendHistoryRepo(
  overrides: Partial<ITrendHistoryRepository> = {},
): ITrendHistoryRepository {
  return {
    append: vi.fn(),
    listByOwner: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

export function createMockSearchAnalyticsRepo(
  overrides: Partial<ISearchAnalyticsRepository> = {},
): ISearchAnalyticsRepository {
  return {
    recordQuery: vi.fn(),
    listPopular: vi.fn().mockResolvedValue([]),
    listTrending: vi.fn().mockResolvedValue([]),
    findByPrefix: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

export function makePortfolioMetrics(overrides: Partial<PortfolioMetricsDocument> = {}): PortfolioMetricsDocument {
  return {
    ownerId: oid(),
    totalProfileViews: 0,
    totalPortfolioViews: 0,
    totalLikes: 0,
    totalComments: 0,
    totalShares: 0,
    totalBookmarks: 0,
    followersCount: 0,
    engagementRate: 0,
    recruiterProfileVisits: 0,
    jobApplicationsCount: 0,
    collaborationRequestsCount: 0,
    acceptedCollaborationsCount: 0,
    computedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as PortfolioMetricsDocument;
}

export function makeRecruiterMetrics(overrides: Partial<RecruiterMetricsDocument> = {}): RecruiterMetricsDocument {
  return {
    recruiterId: oid(),
    openJobs: 0,
    closedJobs: 0,
    draftJobs: 0,
    archivedJobs: 0,
    applicationsReceived: 0,
    avgMatchScore: 0,
    shortlisted: 0,
    interviewed: 0,
    offered: 0,
    accepted: 0,
    rejected: 0,
    interviewRate: 0,
    offerRate: 0,
    acceptanceRate: 0,
    hiringFunnel: { ...EMPTY_APPLICATION_STATUS_BREAKDOWN },
    topSkills: [],
    topCategories: [],
    computedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as RecruiterMetricsDocument;
}

export function makeCommunityMetrics(overrides: Partial<CommunityMetricsDocument> = {}): CommunityMetricsDocument {
  return {
    scope: 'platform',
    trendingPosts: [],
    mostActiveDesignerIds: [],
    popularCategories: [],
    popularSkills: [],
    trendingColors: [],
    trendingFabrics: [],
    trendingStyles: [],
    topAiTags: [],
    growthByWeek: [],
    computedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as CommunityMetricsDocument;
}

export function makeSnapshot(overrides: Partial<AnalyticsSnapshotDocument> = {}): AnalyticsSnapshotDocument {
  return {
    subjectType: 'designer',
    subjectId: oid(),
    period: 'week',
    periodStart: new Date(),
    metrics: {},
    computedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as AnalyticsSnapshotDocument;
}
