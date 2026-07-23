import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { SearchService } from '@services/search.service';
import type { JobService } from '@services/job.service';
import type { CollaborationService } from '@services/collaboration.service';
import type { PostService } from '@services/post.service';
import type { SearchHistoryService } from '@services/search/search-history.service';
import type { SearchAnalyticsService } from '@services/search/search-analytics.service';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { ProfileDocument } from '@models/profile.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { UserDocument } from '@models/user.model';

function oid(): string {
  return new Types.ObjectId().toString();
}

function fakeProfile(overrides: Partial<ProfileDocument> = {}): ProfileDocument {
  const userId = new Types.ObjectId();
  return {
    id: oid(),
    userId,
    profileType: 'designer',
    displayName: 'Aria Voss',
    headline: null,
    bio: null,
    phone: null,
    photoUrl: null,
    coverUrl: null,
    skills: [],
    softwareSkills: [],
    experience: [],
    education: [],
    socialLinks: {},
    location: null,
    company: null,
    careerGoals: null,
    jobInterests: [],
    availability: null,
    followersCount: 0,
    followingCount: 0,
    portfolioProjectsCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as ProfileDocument;
}

function fakeUser(userId: string, overrides: Partial<UserDocument> = {}): UserDocument {
  return {
    id: userId,
    username: 'aria',
    name: 'Aria Voss',
    email: 'aria@example.com',
    role: 'designer',
    isSuspended: false,
    isVerified: true,
    ...overrides,
  } as unknown as UserDocument;
}

function fakeProject(overrides: Partial<PortfolioProjectDocument> = {}): PortfolioProjectDocument {
  return {
    id: oid(),
    ownerId: new Types.ObjectId(),
    title: 'Monsoon Bridal',
    description: null,
    category: 'Bridal',
    subcategory: null,
    tags: [],
    designProcess: null,
    materialsUsed: [],
    projectDate: null,
    visibility: 'public',
    thumbnailMediaId: null,
    thumbnailUrl: null,
    mediaCount: 1,
    aggregateAiTags: { garmentTypes: [], styles: [], colorPalette: [], fabrics: [], keywords: [], seasons: [], occasions: [], patterns: [], fashionCategories: [] },
    latestTrendScore: null,
    likesCount: 0,
    commentsCount: 0,
    bookmarksCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as PortfolioProjectDocument;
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

function createMockPortfolioRepo(overrides: Partial<IPortfolioProjectRepository> = {}): IPortfolioProjectRepository {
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

function fakeJobResult() {
  return { items: [], page: 1, limit: 5, totalItems: 0, totalPages: 0 };
}

function fakeCollaborationResult() {
  return { items: [], page: 1, limit: 5, totalItems: 0, totalPages: 0 };
}

function fakePostResult() {
  return { items: [], nextCursor: null, hasMore: false };
}

function buildService(overrides: {
  profileRepo?: IProfileRepository;
  userRepo?: IUserRepository;
  portfolioRepo?: IPortfolioProjectRepository;
  jobSvc?: Partial<JobService>;
  collaborationSvc?: Partial<CollaborationService>;
  postSvc?: Partial<PostService>;
  historyService?: Partial<SearchHistoryService>;
  analyticsService?: Partial<SearchAnalyticsService>;
} = {}) {
  const jobSvc = { listPublicJobs: vi.fn().mockResolvedValue(fakeJobResult()), ...overrides.jobSvc } as unknown as JobService;
  const collaborationSvc = {
    listPublicCollaborations: vi.fn().mockResolvedValue(fakeCollaborationResult()),
    ...overrides.collaborationSvc,
  } as unknown as CollaborationService;
  const postSvc = { searchPosts: vi.fn().mockResolvedValue(fakePostResult()), ...overrides.postSvc } as unknown as PostService;
  const historyService = { recordSearch: vi.fn(), ...overrides.historyService } as unknown as SearchHistoryService;
  const analyticsService = { recordQuery: vi.fn(), ...overrides.analyticsService } as unknown as SearchAnalyticsService;

  const service = new SearchService(
    overrides.profileRepo ?? createMockProfileRepo(),
    overrides.userRepo ?? createMockUserRepo(),
    overrides.portfolioRepo ?? createMockPortfolioRepo(),
    jobSvc,
    collaborationSvc,
    postSvc,
    historyService,
    analyticsService,
  );
  return { service, jobSvc, collaborationSvc, postSvc, historyService, analyticsService };
}

describe('SearchService.searchDesigners', () => {
  it('excludes suspended users from the results', async () => {
    const userId = oid();
    const profile = fakeProfile({ userId: new Types.ObjectId(userId) } as Partial<ProfileDocument>);
    const profileRepo = createMockProfileRepo({ searchDesignersAdvanced: vi.fn().mockResolvedValue([profile]) });
    const userRepo = createMockUserRepo({ findByIds: vi.fn().mockResolvedValue([fakeUser(userId, { isSuspended: true })]) });
    const { service } = buildService({ profileRepo, userRepo });

    const result = await service.searchDesigners(undefined, {});
    expect(result.items).toHaveLength(0);
  });

  it('records history and analytics only when a text query was actually given', async () => {
    const requesterId = oid();
    const { service, historyService, analyticsService } = buildService();

    await service.searchDesigners(requesterId, {});
    expect(historyService.recordSearch).not.toHaveBeenCalled();
    expect(analyticsService.recordQuery).not.toHaveBeenCalled();

    await service.searchDesigners(requesterId, { q: 'minimalist' });
    expect(historyService.recordSearch).toHaveBeenCalledWith(requesterId, 'minimalist', 'designers', 0);
    expect(analyticsService.recordQuery).toHaveBeenCalledWith('minimalist', 'designers');
  });

  it('never records history for an anonymous (unauthenticated) searcher, but still records analytics', async () => {
    const { service, historyService, analyticsService } = buildService();
    await service.searchDesigners(undefined, { q: 'streetwear' });
    expect(historyService.recordSearch).not.toHaveBeenCalled();
    expect(analyticsService.recordQuery).toHaveBeenCalledWith('streetwear', 'designers');
  });
});

describe('SearchService.searchPortfolios', () => {
  it('maps every filter through to the repository and returns cursor-paginated project DTOs', async () => {
    const project = fakeProject();
    const portfolioRepo = createMockPortfolioRepo({ searchAdvanced: vi.fn().mockResolvedValue([project]) });
    const { service } = buildService({ portfolioRepo });

    const result = await service.searchPortfolios(undefined, { garmentType: 'gown', color: 'beige' });
    expect(portfolioRepo.searchAdvanced).toHaveBeenCalledWith(
      expect.objectContaining({ garmentType: 'gown', color: 'beige' }),
      null,
      21,
    );
    expect(result.items[0].id).toBe(project.id);
  });
});

describe('SearchService delegation', () => {
  it('searchJobs delegates to JobService and records the search', async () => {
    const requesterId = oid();
    const { service, jobSvc, historyService } = buildService();
    await service.searchJobs(requesterId, { q: 'illustrator' }, {});
    expect(jobSvc.listPublicJobs).toHaveBeenCalledWith({ q: 'illustrator' }, {});
    expect(historyService.recordSearch).toHaveBeenCalledWith(requesterId, 'illustrator', 'jobs', 0);
  });

  it('searchCollaborations delegates to CollaborationService', async () => {
    const { service, collaborationSvc } = buildService();
    await service.searchCollaborations(undefined, { q: 'embroidery' }, {});
    expect(collaborationSvc.listPublicCollaborations).toHaveBeenCalledWith({ q: 'embroidery' }, {});
  });

  it('searchPosts delegates to PostService', async () => {
    const { service, postSvc } = buildService();
    await service.searchPosts(undefined, 'linen', {});
    expect(postSvc.searchPosts).toHaveBeenCalledWith('linen', {}, undefined);
  });
});

describe('SearchService.globalSearch', () => {
  it('interprets the query, fans out to every entity in parallel, and records exactly once', async () => {
    const requesterId = oid();
    const { service, jobSvc, collaborationSvc, postSvc, historyService, analyticsService } = buildService();

    const result = await service.globalSearch(requesterId, 'minimalist beige bridal gowns');

    expect(result.matchedTerms.length).toBeGreaterThan(0);
    expect(result.suggestedCategory).toBeNull();
    expect(jobSvc.listPublicJobs).toHaveBeenCalledTimes(1);
    expect(collaborationSvc.listPublicCollaborations).toHaveBeenCalledTimes(1);
    expect(postSvc.searchPosts).toHaveBeenCalledWith('minimalist beige bridal gowns', expect.any(Object), undefined);
    expect(historyService.recordSearch).toHaveBeenCalledTimes(1);
    expect(analyticsService.recordQuery).toHaveBeenCalledWith('minimalist beige bridal gowns', 'all');
  });

  it('surfaces a designer-routing hint for role-flavored queries', async () => {
    const { service } = buildService();
    const result = await service.globalSearch(undefined, 'sustainable linen designers');
    expect(result.suggestedCategory).toBe('designers');
  });
});
