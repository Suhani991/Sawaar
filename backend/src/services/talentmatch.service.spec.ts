import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { TalentMatchService } from '@services/talentmatch.service';
import type { JobDocument } from '@models/job.model';
import type { JobRecommendationDocument } from '@models/job-recommendation.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { ProfileDocument } from '@models/profile.model';
import type { UserDocument } from '@models/user.model';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { CandidateProfile, IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IJobRecommendationRepository } from '@interfaces/job-recommendation-repository.interface';
import type { ExplanationResult, IExplanationService } from '@interfaces/explanation-service.interface';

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

function createMockPortfolioProjectRepo(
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

function createMockRecommendationRepo(
  overrides: Partial<IJobRecommendationRepository> = {},
): IJobRecommendationRepository {
  return {
    upsert: vi.fn().mockImplementation((input) => ({ id: 'rec-1', ...input })),
    findById: vi.fn(),
    existsFreshByJob: vi.fn().mockResolvedValue(false),
    countFreshByJobs: vi.fn().mockResolvedValue(0),
    listByJob: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    listByDesigner: vi.fn().mockResolvedValue([]),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockExplanationService(
  overrides: Partial<IExplanationService> = {},
): IExplanationService {
  return {
    explainMatch: vi.fn(),
    ...overrides,
  };
}

const recruiterId = new Types.ObjectId().toString();
const jobId = new Types.ObjectId().toString();
const designerId = new Types.ObjectId();

function fakeJob(overrides: Partial<JobDocument> = {}): JobDocument {
  return {
    id: jobId,
    _id: new Types.ObjectId(jobId),
    recruiterId: new Types.ObjectId(recruiterId),
    title: 'Senior Designer',
    category: 'Luxury Fashion',
    requiredSkills: ['Pattern Making', 'Draping'],
    preferredSkills: ['Sustainable Design'],
    experienceLevel: 'mid',
    ...overrides,
  } as unknown as JobDocument;
}

function fakeCandidate(overrides: Partial<CandidateProfile> = {}): CandidateProfile {
  return {
    userId: designerId.toString(),
    displayName: 'Ada Lovelace',
    headline: 'Senior fashion designer',
    skills: ['Pattern Making', 'Draping'],
    softwareSkills: ['Illustrator'],
    hasEducation: true,
    experienceYears: 4,
    overlapCount: 2,
    ...overrides,
  };
}

const topProjectId = new Types.ObjectId();

function fakeProject(overrides: Partial<PortfolioProjectDocument> = {}): PortfolioProjectDocument {
  return {
    id: topProjectId.toString(),
    category: 'Luxury Fashion',
    visibility: 'public',
    thumbnailUrl: 'https://cdn.example/thumb.jpg',
    title: 'Monsoon Collection',
    mediaCount: 5,
    likesCount: 10,
    commentsCount: 2,
    bookmarksCount: 1,
    aggregateAiTags: { garmentTypes: [], styles: [], colorPalette: [], fabrics: [], keywords: [] },
    latestTrendScore: { score: 80, confidence: 90, computedAt: new Date() },
    createdAt: new Date(),
    ...overrides,
  } as unknown as PortfolioProjectDocument;
}

describe('TalentMatchService.generateRecommendations', () => {
  it('rejects a non-owner recruiter with 403', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const service = new TalentMatchService(
      jobRepo,
      createMockProfileRepo(),
      createMockPortfolioProjectRepo(),
      createMockUserRepo(),
      createMockRecommendationRepo(),
      createMockExplanationService(),
    );

    const intruder = new Types.ObjectId().toString();
    await expect(service.generateRecommendations(intruder, jobId)).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('skips regeneration when fresh recommendations already exist and force is not set', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const recommendationRepo = createMockRecommendationRepo({
      existsFreshByJob: vi.fn().mockResolvedValue(true),
    });
    const profileRepo = createMockProfileRepo();
    const service = new TalentMatchService(
      jobRepo,
      profileRepo,
      createMockPortfolioProjectRepo(),
      createMockUserRepo(),
      recommendationRepo,
      createMockExplanationService(),
    );

    const result = await service.generateRecommendations(recruiterId, jobId);
    expect(result).toEqual({ generated: 0, skipped: true });
    expect(profileRepo.findCandidatesBySkills).not.toHaveBeenCalled();
  });

  it('recomputes even when fresh recommendations exist if force is set', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const recommendationRepo = createMockRecommendationRepo({
      existsFreshByJob: vi.fn().mockResolvedValue(true),
    });
    const profileRepo = createMockProfileRepo({
      findCandidatesBySkills: vi.fn().mockResolvedValue([]),
    });
    const service = new TalentMatchService(
      jobRepo,
      profileRepo,
      createMockPortfolioProjectRepo(),
      createMockUserRepo(),
      recommendationRepo,
      createMockExplanationService(),
    );

    const result = await service.generateRecommendations(recruiterId, jobId, { force: true });
    expect(result.skipped).toBe(false);
    expect(profileRepo.findCandidatesBySkills).toHaveBeenCalled();
  });

  it('returns generated: 0 without error when no candidates pass the skill-overlap prefilter', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const recommendationRepo = createMockRecommendationRepo();
    const service = new TalentMatchService(
      jobRepo,
      createMockProfileRepo({ findCandidatesBySkills: vi.fn().mockResolvedValue([]) }),
      createMockPortfolioProjectRepo(),
      createMockUserRepo(),
      recommendationRepo,
      createMockExplanationService(),
    );

    const result = await service.generateRecommendations(recruiterId, jobId);
    expect(result).toEqual({ generated: 0, skipped: false });
    expect(recommendationRepo.upsert).not.toHaveBeenCalled();
  });

  it('scores, explains, ranks, and upserts recommendations for the prefiltered pool', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const profileRepo = createMockProfileRepo({
      findCandidatesBySkills: vi.fn().mockResolvedValue([fakeCandidate()]),
    });
    const portfolioProjectRepo = createMockPortfolioProjectRepo({
      findAllByOwner: vi.fn().mockResolvedValue([fakeProject()]),
    });
    const recommendationRepo = createMockRecommendationRepo();
    const explanationResult: ExplanationResult = {
      adjustedScore: 90,
      confidence: 85,
      summary: 'Excellent match.',
      reasons: ['Matches required skills.'],
    };
    const explanationService = createMockExplanationService({
      explainMatch: vi.fn().mockResolvedValue(explanationResult),
    });

    const service = new TalentMatchService(
      jobRepo,
      profileRepo,
      portfolioProjectRepo,
      createMockUserRepo(),
      recommendationRepo,
      explanationService,
    );

    const result = await service.generateRecommendations(recruiterId, jobId);

    expect(result.generated).toBe(1);
    expect(recommendationRepo.upsert).toHaveBeenCalledOnce();
    const upsertArg = vi.mocked(recommendationRepo.upsert).mock.calls[0][0];
    expect(upsertArg.rank).toBe(1);
    expect(upsertArg.designerId.toString()).toBe(designerId.toString());
    expect(upsertArg.summary).toBe('Excellent match.');
    expect(upsertArg.topProjectId?.toString()).toBe(topProjectId.toString());
  });

  it('clamps a wildly different AI-adjusted score to within the deterministic score ± 8', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const profileRepo = createMockProfileRepo({
      findCandidatesBySkills: vi.fn().mockResolvedValue([fakeCandidate()]),
    });
    const portfolioProjectRepo = createMockPortfolioProjectRepo({
      findAllByOwner: vi.fn().mockResolvedValue([fakeProject()]),
    });
    const recommendationRepo = createMockRecommendationRepo();
    const explanationService = createMockExplanationService({
      explainMatch: vi.fn().mockResolvedValue({
        adjustedScore: 1, // wildly low relative to the deterministic score
        confidence: 50,
        summary: 'Suspiciously low.',
        reasons: ['n/a'],
      }),
    });

    const service = new TalentMatchService(
      jobRepo,
      profileRepo,
      portfolioProjectRepo,
      createMockUserRepo(),
      recommendationRepo,
      explanationService,
    );

    await service.generateRecommendations(recruiterId, jobId);

    const upsertArg = vi.mocked(recommendationRepo.upsert).mock.calls[0][0];
    expect(upsertArg.score).toBeGreaterThanOrEqual(upsertArg.deterministicScore - 8);
  });

  it('falls back to a deterministic-only explanation without throwing when the AI call fails', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const profileRepo = createMockProfileRepo({
      findCandidatesBySkills: vi.fn().mockResolvedValue([fakeCandidate()]),
    });
    const portfolioProjectRepo = createMockPortfolioProjectRepo({
      findAllByOwner: vi.fn().mockResolvedValue([fakeProject()]),
    });
    const recommendationRepo = createMockRecommendationRepo();
    const explanationService = createMockExplanationService({
      explainMatch: vi.fn().mockRejectedValue(new Error('Gemini is down')),
    });

    const service = new TalentMatchService(
      jobRepo,
      profileRepo,
      portfolioProjectRepo,
      createMockUserRepo(),
      recommendationRepo,
      explanationService,
    );

    const result = await service.generateRecommendations(recruiterId, jobId);

    expect(result.generated).toBe(1);
    const upsertArg = vi.mocked(recommendationRepo.upsert).mock.calls[0][0];
    expect(upsertArg.score).toBe(upsertArg.deterministicScore);
    expect(upsertArg.reasons.length).toBeGreaterThan(0);
  });
});

describe('TalentMatchService read paths (ownership + enrichment)', () => {
  it('rejects getTopCandidates for a non-owner with 403', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const service = new TalentMatchService(
      jobRepo,
      createMockProfileRepo(),
      createMockPortfolioProjectRepo(),
      createMockUserRepo(),
      createMockRecommendationRepo(),
      createMockExplanationService(),
    );

    const intruder = new Types.ObjectId().toString();
    await expect(
      service.getTopCandidates(intruder, jobId, {}, 'score', {}),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('enriches top-candidate results with designer display info', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const recommendationDoc = {
      id: 'rec-1',
      jobId: new Types.ObjectId(jobId),
      designerId,
      score: 90,
      deterministicScore: 88,
      confidence: 80,
      matchedSkills: ['Pattern Making'],
      missingSkills: [],
      portfolioStrength: 70,
      breakdown: {},
      summary: 'Great fit',
      reasons: ['reason'],
      interviewPriority: 'high',
      rank: 1,
      topProjectId: null,
      topProjectTitle: null,
      topProjectThumbnailUrl: null,
      computedAt: new Date(),
      expiresAt: new Date(),
    } as unknown as JobRecommendationDocument;

    const recommendationRepo = createMockRecommendationRepo({
      listByJob: vi.fn().mockResolvedValue({ items: [recommendationDoc], totalItems: 1 }),
    });
    const profileRepo = createMockProfileRepo({
      findByUserIds: vi.fn().mockResolvedValue([
        {
          userId: designerId,
          displayName: 'Ada Lovelace',
          headline: 'Senior designer',
          photoUrl: null,
        } as unknown as ProfileDocument,
      ]),
    });
    const userRepo = createMockUserRepo({
      findByIds: vi.fn().mockResolvedValue([
        { id: designerId.toString(), username: 'ada' } as unknown as UserDocument,
      ]),
    });

    const service = new TalentMatchService(
      jobRepo,
      profileRepo,
      createMockPortfolioProjectRepo(),
      userRepo,
      recommendationRepo,
      createMockExplanationService(),
    );

    const result = await service.getTopCandidates(recruiterId, jobId, {}, 'score', {});
    expect(result.items[0].designer.username).toBe('ada');
    expect(result.items[0].designer.displayName).toBe('Ada Lovelace');
  });

  it('404s when a recommendation does not exist', async () => {
    const recommendationRepo = createMockRecommendationRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = new TalentMatchService(
      createMockJobRepo(),
      createMockProfileRepo(),
      createMockPortfolioProjectRepo(),
      createMockUserRepo(),
      recommendationRepo,
      createMockExplanationService(),
    );

    await expect(service.getRecommendationDetail(recruiterId, 'missing')).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
