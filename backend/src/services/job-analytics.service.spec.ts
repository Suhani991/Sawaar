import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { JobAnalyticsService } from '@services/job-analytics.service';
import type { IJobApplicationRepository } from '@interfaces/job-application-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { JobDocument } from '@models/job.model';
import type { JobApplicationDocument } from '@models/job-application.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';

function createMockApplicationRepo(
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
    listByJobIds: vi.fn().mockResolvedValue([]),
    countByJobIds: vi.fn().mockResolvedValue(0),
    countByJobIdsAndStatus: vi.fn().mockResolvedValue(0),
    countByStatusForJobs: vi.fn().mockResolvedValue({
      applied: 0,
      under_review: 0,
      shortlisted: 0,
      interview_scheduled: 0,
      offer_extended: 0,
      accepted: 0,
      rejected: 0,
    }),
    topApplicantsForJobs: vi.fn().mockResolvedValue([]),
    averageMatchScoreForJobs: vi.fn().mockResolvedValue(null),
    countByDesigner: vi.fn().mockResolvedValue(0),
    countByStatusForDesigner: vi.fn().mockResolvedValue({ applied: 0, under_review: 0, shortlisted: 0, interview_scheduled: 0, offer_extended: 0, accepted: 0, rejected: 0 }),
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

function createMockProjectRepo(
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

const RECRUITER_ID = new Types.ObjectId().toString();
const JOB_ID = new Types.ObjectId().toString();
const OTHER_RECRUITER_ID = new Types.ObjectId().toString();

function makeJob(overrides: Partial<JobDocument> = {}): JobDocument {
  return {
    id: JOB_ID,
    recruiterId: new Types.ObjectId(RECRUITER_ID),
    requiredSkills: ['Pattern Making'],
    preferredSkills: ['Draping'],
    viewsCount: 10,
    ...overrides,
  } as JobDocument;
}

function makeApplication(overrides: Partial<JobApplicationDocument> = {}): JobApplicationDocument {
  return {
    id: new Types.ObjectId().toString(),
    jobId: new Types.ObjectId(JOB_ID),
    designerId: new Types.ObjectId(),
    ...overrides,
  } as JobApplicationDocument;
}

function makeProject(overrides: Partial<PortfolioProjectDocument> = {}): PortfolioProjectDocument {
  return {
    latestTrendScore: { score: 75, confidence: 90, computedAt: new Date() },
    ...overrides,
  } as PortfolioProjectDocument;
}

function buildService(opts: {
  applicationRepo?: IJobApplicationRepository;
  jobRepo?: IJobRepository;
  profileRepo?: IProfileRepository;
  projectRepo?: IPortfolioProjectRepository;
  userRepo?: IUserRepository;
} = {}) {
  return new JobAnalyticsService(
    opts.applicationRepo ?? createMockApplicationRepo(),
    opts.jobRepo ?? createMockJobRepo({ listAllByRecruiter: vi.fn().mockResolvedValue([makeJob()]) }),
    opts.profileRepo ?? createMockProfileRepo(),
    opts.projectRepo ?? createMockProjectRepo(),
    opts.userRepo ?? createMockUserRepo(),
  );
}

describe('JobAnalyticsService.getAnalytics', () => {
  it('aggregates across every job the recruiter owns when no jobId is given', async () => {
    const jobRepo = createMockJobRepo({
      listAllByRecruiter: vi.fn().mockResolvedValue([makeJob({ viewsCount: 10 }), makeJob({ viewsCount: 5 })]),
    });
    const applicationRepo = createMockApplicationRepo({ countByJobIds: vi.fn().mockResolvedValue(7) });
    const service = buildService({ jobRepo, applicationRepo });

    const result = await service.getAnalytics(RECRUITER_ID);

    expect(result.jobViews).toBe(15);
    expect(result.applicationCount).toBe(7);
  });

  it('scopes to a single job when jobId is given, and rejects a non-owning recruiter', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob()) });
    const service = buildService({ jobRepo });

    await expect(service.getAnalytics(OTHER_RECRUITER_ID, JOB_ID)).rejects.toMatchObject({ statusCode: 403 });

    const result = await service.getAnalytics(RECRUITER_ID, JOB_ID);
    expect(result.jobViews).toBe(10);
  });

  it('ranks top skills by frequency across the recruiter\'s job postings', async () => {
    const jobRepo = createMockJobRepo({
      listAllByRecruiter: vi.fn().mockResolvedValue([
        makeJob({ requiredSkills: ['Pattern Making', 'Draping'], preferredSkills: [] }),
        makeJob({ requiredSkills: ['Pattern Making'], preferredSkills: ['Sustainable Design'] }),
      ]),
    });
    const service = buildService({ jobRepo });

    const result = await service.getAnalytics(RECRUITER_ID);

    expect(result.topSkills[0]).toEqual({ skill: 'Pattern Making', count: 2 });
  });

  it('enriches most active designers with a designer summary', async () => {
    const designerId = new Types.ObjectId().toString();
    const applicationRepo = createMockApplicationRepo({
      topApplicantsForJobs: vi.fn().mockResolvedValue([{ designerId, applicationCount: 3 }]),
    });
    const profileRepo = createMockProfileRepo({
      findByUserIds: vi.fn().mockResolvedValue([
        { userId: new Types.ObjectId(designerId), displayName: 'Aria Chen', headline: null, photoUrl: null },
      ]),
    });
    const userRepo = createMockUserRepo({
      findByIds: vi.fn().mockResolvedValue([{ id: designerId, username: 'ariachen' }]),
    });
    const service = buildService({ applicationRepo, profileRepo, userRepo });

    const result = await service.getAnalytics(RECRUITER_ID);

    expect(result.mostActiveDesigners[0]).toMatchObject({
      applicationCount: 3,
      designer: { displayName: 'Aria Chen' },
    });
  });

  it('buckets applicants into the TrendPulse distribution based on their average portfolio trend score', async () => {
    const designerId = new Types.ObjectId().toString();
    const applicationRepo = createMockApplicationRepo({
      listByJobIds: vi.fn().mockResolvedValue([makeApplication({ designerId: new Types.ObjectId(designerId) })]),
    });
    const projectRepo = createMockProjectRepo({
      findAllByOwner: vi.fn().mockResolvedValue([makeProject({ latestTrendScore: { score: 75, confidence: 90, computedAt: new Date() } })]),
    });
    const service = buildService({ applicationRepo, projectRepo });

    const result = await service.getAnalytics(RECRUITER_ID);

    const bucket = result.trendPulseDistribution.find((b) => b.bucket === '61-80');
    expect(bucket?.count).toBe(1);
  });

  it('buckets a designer with no scored portfolio projects as not_scored', async () => {
    const designerId = new Types.ObjectId().toString();
    const applicationRepo = createMockApplicationRepo({
      listByJobIds: vi.fn().mockResolvedValue([makeApplication({ designerId: new Types.ObjectId(designerId) })]),
    });
    const projectRepo = createMockProjectRepo({ findAllByOwner: vi.fn().mockResolvedValue([]) });
    const service = buildService({ applicationRepo, projectRepo });

    const result = await service.getAnalytics(RECRUITER_ID);

    const bucket = result.trendPulseDistribution.find((b) => b.bucket === 'not_scored');
    expect(bucket?.count).toBe(1);
  });
});
