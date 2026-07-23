import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { DiscoveryService } from '@services/search/discovery.service';
import type { IProfileRepository, CandidateProfile } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IJobRecommendationRepository } from '@interfaces/job-recommendation-repository.interface';
import type { ProfileDocument } from '@models/profile.model';
import type { JobDocument } from '@models/job.model';
import type { JobRecommendationDocument } from '@models/job-recommendation.model';

function oid(): string {
  return new Types.ObjectId().toString();
}

function fakeProfile(userId: string, skills: string[] = ['pattern making']): ProfileDocument {
  return {
    id: oid(),
    userId: new Types.ObjectId(userId),
    skills,
    displayName: 'Designer',
    username: 'designer',
    headline: null,
    photoUrl: null,
  } as unknown as ProfileDocument;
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
    findCandidatesBySkills: vi.fn().mockResolvedValue([]),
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

function createMockCollaborationRepo(overrides: Partial<ICollaborationRepository> = {}): ICollaborationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    setStatus: vi.fn(),
    incrementCount: vi.fn(),
    listByOwner: vi.fn(),
    listByIds: vi.fn(),
    listPublic: vi.fn(),
    getTopRequiredSkills: vi.fn().mockResolvedValue([]),
    recommendForSkills: vi.fn().mockResolvedValue([]),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockJobRepo(overrides: Partial<IJobRepository> = {}): IJobRepository {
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

function createMockJobRecommendationRepo(
  overrides: Partial<IJobRecommendationRepository> = {},
): IJobRecommendationRepository {
  return {
    upsert: vi.fn(),
    findById: vi.fn(),
    existsFreshByJob: vi.fn(),
    countFreshByJobs: vi.fn().mockResolvedValue(0),
    listByJob: vi.fn(),
    listByDesigner: vi.fn().mockResolvedValue([]),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

describe('DiscoveryService.recommendedDesigners', () => {
  it('returns nothing for a designer with no skills on their profile', async () => {
    const userId = oid();
    const profileRepo = createMockProfileRepo({ findByUserId: vi.fn().mockResolvedValue(fakeProfile(userId, [])) });
    const service = new DiscoveryService(profileRepo);
    expect(await service.recommendedDesigners(userId)).toEqual([]);
  });

  it('excludes the requester from their own recommendations', async () => {
    const userId = oid();
    const otherId = oid();
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue(fakeProfile(userId, ['embroidery'])),
      findCandidatesBySkills: vi.fn().mockResolvedValue([
        { userId, overlapCount: 1 } as unknown as CandidateProfile,
        { userId: otherId, overlapCount: 1 } as unknown as CandidateProfile,
      ]),
      findByUserIds: vi.fn().mockResolvedValue([fakeProfile(otherId)]),
    });
    const userRepo = createMockUserRepo({
      findByIds: vi.fn().mockResolvedValue([{ id: otherId, username: 'x', isSuspended: false } as never]),
    });
    const service = new DiscoveryService(profileRepo, userRepo);

    const result = await service.recommendedDesigners(userId);
    expect(result).toHaveLength(1);
    expect(result[0].userId).toBe(otherId);
  });
});

describe('DiscoveryService.recommendedJobs', () => {
  it('only surfaces recommendations for jobs that are still open', async () => {
    const designerId = oid();
    const openJobId = oid();
    const closedJobId = oid();
    const jobRecRepo = createMockJobRecommendationRepo({
      listByDesigner: vi.fn().mockResolvedValue([
        { jobId: new Types.ObjectId(openJobId), score: 90, matchedSkills: [], missingSkills: [], summary: 'great fit' } as unknown as JobRecommendationDocument,
        { jobId: new Types.ObjectId(closedJobId), score: 80, matchedSkills: [], missingSkills: [], summary: 'closed' } as unknown as JobRecommendationDocument,
      ]),
    });
    const jobRepo = createMockJobRepo({
      findById: vi.fn().mockImplementation(async (id: string) => {
        if (id === openJobId) {
          return { id: openJobId, status: 'open', title: 'Lead Designer', recruiterId: new Types.ObjectId() } as unknown as JobDocument;
        }
        return { id: closedJobId, status: 'closed' } as unknown as JobDocument;
      }),
    });
    const service = new DiscoveryService(
      createMockProfileRepo(),
      createMockUserRepo(),
      createMockPortfolioRepo(),
      createMockCollaborationRepo(),
      jobRepo,
      jobRecRepo,
    );

    const result = await service.recommendedJobs(designerId);
    expect(result).toHaveLength(1);
    expect(result[0].job.id).toBe(openJobId);
    expect(result[0].score).toBe(90);
  });
});

describe('DiscoveryService.recommendedCollaborations', () => {
  it('returns nothing when the designer has no skills to match against', async () => {
    const userId = oid();
    const profileRepo = createMockProfileRepo({ findByUserId: vi.fn().mockResolvedValue(fakeProfile(userId, [])) });
    const service = new DiscoveryService(profileRepo);
    expect(await service.recommendedCollaborations(userId)).toEqual([]);
  });
});
