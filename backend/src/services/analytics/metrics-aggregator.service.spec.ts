import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { MetricsAggregatorService } from '@services/analytics/metrics-aggregator.service';
import type { JobAnalyticsService, AnalyticsDto } from '@services/job-analytics.service';
import type { RecruiterDashboardService, RecruiterDashboardDto } from '@services/recruiter-dashboard.service';
import {
  createMockProfileRepo,
  createMockProjectRepo,
  createMockPostRepo,
  createMockJobRepo,
  createMockJobApplicationRepo,
  createMockCollaborationInvitationRepo,
  createMockSearchHistoryRepo,
  createMockUserRepo,
  createMockAiAnalysisRepo,
  createMockPortfolioMetricsRepo,
  createMockRecruiterMetricsRepo,
  createMockCommunityMetricsRepo,
  createMockSnapshotRepo,
  makePortfolioMetrics,
  makeRecruiterMetrics,
  makeCommunityMetrics,
  makeSnapshot,
} from '@services/analytics/test-mocks';

const OWNER_ID = new Types.ObjectId().toString();
const RECRUITER_ID = new Types.ObjectId().toString();

const EMPTY_FUNNEL = {
  applied: 0,
  under_review: 0,
  shortlisted: 0,
  interview_scheduled: 0,
  offer_extended: 0,
  accepted: 0,
  rejected: 0,
};

function fakeJobAnalyticsService(analytics: Partial<AnalyticsDto> = {}): JobAnalyticsService {
  return {
    getAnalytics: vi.fn().mockResolvedValue({
      jobViews: 0,
      applicationCount: 0,
      topSkills: [],
      averageMatchScore: null,
      hiringFunnel: { ...EMPTY_FUNNEL },
      mostActiveDesigners: [],
      trendPulseDistribution: [],
      ...analytics,
    }),
  } as unknown as JobAnalyticsService;
}

function fakeRecruiterDashboardService(dashboard: Partial<RecruiterDashboardDto> = {}): RecruiterDashboardService {
  return {
    getDashboard: vi.fn().mockResolvedValue({
      openJobs: 0,
      closedJobs: 0,
      archivedJobs: 0,
      draftJobs: 0,
      totalApplicants: 0,
      shortlistedCandidates: 0,
      recommendedDesigners: 0,
      applicationPipeline: { ...EMPTY_FUNNEL },
      recentActivity: [],
      ...dashboard,
    }),
  } as unknown as RecruiterDashboardService;
}

function buildService(overrides: Partial<Record<string, unknown>> = {}) {
  return new MetricsAggregatorService(
    (overrides.profileRepo as never) ?? createMockProfileRepo(),
    (overrides.portfolioProjectRepo as never) ?? createMockProjectRepo(),
    (overrides.postRepo as never) ?? createMockPostRepo(),
    (overrides.jobRepo as never) ?? createMockJobRepo(),
    (overrides.jobApplicationRepo as never) ?? createMockJobApplicationRepo(),
    (overrides.collaborationInvitationRepo as never) ?? createMockCollaborationInvitationRepo(),
    (overrides.searchHistoryRepo as never) ?? createMockSearchHistoryRepo(),
    (overrides.userRepo as never) ?? createMockUserRepo(),
    (overrides.aiAnalysisRepo as never) ?? createMockAiAnalysisRepo(),
    (overrides.portfolioMetricsRepo as never) ?? createMockPortfolioMetricsRepo(),
    (overrides.recruiterMetricsRepo as never) ?? createMockRecruiterMetricsRepo(),
    (overrides.communityMetricsRepo as never) ?? createMockCommunityMetricsRepo(),
    (overrides.snapshotRepo as never) ?? createMockSnapshotRepo(),
    (overrides.jobAnalyticsSvc as never) ?? fakeJobAnalyticsService(),
    (overrides.recruiterDashboardSvc as never) ?? fakeRecruiterDashboardService(),
  );
}

describe('MetricsAggregatorService.getPortfolioMetrics', () => {
  it('returns the cached document without recomputing when it is still fresh', async () => {
    const fresh = makePortfolioMetrics({ computedAt: new Date() });
    const portfolioProjectRepo = createMockProjectRepo();
    const portfolioMetricsRepo = createMockPortfolioMetricsRepo({ findByOwner: vi.fn().mockResolvedValue(fresh) });
    const service = buildService({ portfolioProjectRepo, portfolioMetricsRepo });

    const result = await service.getPortfolioMetrics(OWNER_ID);

    expect(result).toBe(fresh);
    expect(portfolioProjectRepo.sumEngagementByOwner).not.toHaveBeenCalled();
  });

  it('recomputes when the cached document is stale', async () => {
    const stale = makePortfolioMetrics({ computedAt: new Date(Date.now() - 60 * 60 * 1000) });
    const portfolioMetricsRepo = createMockPortfolioMetricsRepo({
      findByOwner: vi.fn().mockResolvedValue(stale),
      upsert: vi.fn().mockResolvedValue(makePortfolioMetrics()),
    });
    const service = buildService({ portfolioMetricsRepo });

    await service.getPortfolioMetrics(OWNER_ID);

    expect(portfolioMetricsRepo.upsert).toHaveBeenCalledOnce();
  });
});

describe('MetricsAggregatorService.refreshPortfolioMetrics', () => {
  it('combines project + post engagement totals and computes the engagement rate', async () => {
    const portfolioProjectRepo = createMockProjectRepo({
      sumEngagementByOwner: vi.fn().mockResolvedValue({ views: 100, likes: 10, comments: 5, bookmarks: 5 }),
    });
    const postRepo = createMockPostRepo({
      sumEngagementByAuthor: vi.fn().mockResolvedValue({ views: 50, likes: 5, comments: 0, bookmarks: 0, shares: 5 }),
    });
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue({ viewsCount: 20, followersCount: 30 }),
    });
    const portfolioMetricsRepo = createMockPortfolioMetricsRepo({
      upsert: vi.fn().mockImplementation((_id, fields) => Promise.resolve(makePortfolioMetrics(fields))),
    });
    const service = buildService({ portfolioProjectRepo, postRepo, profileRepo, portfolioMetricsRepo });

    const result = await service.refreshPortfolioMetrics(OWNER_ID);

    // views: 100 + 50 = 150; engagement: likes(10+5) + comments(5+0) + bookmarks(5+0) + shares(5) = 30
    expect(result.totalPortfolioViews).toBe(150);
    expect(result.totalLikes).toBe(15);
    expect(result.totalShares).toBe(5);
    expect(result.followersCount).toBe(30);
    expect(result.totalProfileViews).toBe(20);
    expect(result.engagementRate).toBeCloseTo((30 / 150) * 100, 5);
  });

  it('is 0 when there are no portfolio views yet, avoiding a division by zero', async () => {
    const portfolioMetricsRepo = createMockPortfolioMetricsRepo({
      upsert: vi.fn().mockImplementation((_id, fields) => Promise.resolve(makePortfolioMetrics(fields))),
    });
    const service = buildService({ portfolioMetricsRepo });

    const result = await service.refreshPortfolioMetrics(OWNER_ID);

    expect(result.engagementRate).toBe(0);
  });
});

describe('MetricsAggregatorService.refreshRecruiterMetrics', () => {
  it('derives interview/offer/acceptance rates from the hiring funnel', async () => {
    const jobAnalyticsSvc = fakeJobAnalyticsService({
      applicationCount: 20,
      hiringFunnel: {
        applied: 5,
        under_review: 5,
        shortlisted: 4,
        interview_scheduled: 3,
        offer_extended: 2,
        accepted: 1,
        rejected: 0,
      },
      topSkills: [{ skill: 'Draping', count: 4 }],
    });
    const jobRepo = createMockJobRepo({
      listAllByRecruiter: vi.fn().mockResolvedValue([{ category: 'Bridal' }, { category: 'Bridal' }, { category: 'Streetwear' }]),
    });
    const recruiterMetricsRepo = createMockRecruiterMetricsRepo({
      upsert: vi.fn().mockImplementation((_id, fields) => Promise.resolve(makeRecruiterMetrics(fields))),
    });
    const service = buildService({ jobAnalyticsSvc, jobRepo, recruiterMetricsRepo });

    const result = await service.refreshRecruiterMetrics(RECRUITER_ID);

    // reachedShortlistOrBeyond = 4+3+2+1 = 10; interviewRate = 10/20*100 = 50
    expect(result.interviewRate).toBe(50);
    // reachedOfferOrBeyond = 2+1 = 3; offerRate = 3/20*100 = 15
    expect(result.offerRate).toBe(15);
    // acceptanceRate = 1/3*100 = 33.33
    expect(result.acceptanceRate).toBeCloseTo(33.33, 1);
    expect(result.topCategories[0]).toEqual({ term: 'Bridal', count: 2 });
    expect(result.hiringFunnel.accepted).toBe(1);
    expect(result.topSkills).toEqual([{ term: 'Draping', count: 4 }]);
  });

  it('reports 0 rates when no applications have been received', async () => {
    const recruiterMetricsRepo = createMockRecruiterMetricsRepo({
      upsert: vi.fn().mockImplementation((_id, fields) => Promise.resolve(makeRecruiterMetrics(fields))),
    });
    const service = buildService({ recruiterMetricsRepo });

    const result = await service.refreshRecruiterMetrics(RECRUITER_ID);

    expect(result.interviewRate).toBe(0);
    expect(result.offerRate).toBe(0);
    expect(result.acceptanceRate).toBe(0);
  });
});

describe('MetricsAggregatorService.refreshCommunityMetrics', () => {
  it('assembles ranked lists from each distribution source and builds the weekly growth curve', async () => {
    const postRepo = createMockPostRepo({
      listTrending: vi.fn().mockResolvedValue([{ id: 'post-1', trendingScore: 42 }]),
      getTopAuthors: vi.fn().mockResolvedValue([{ authorId: 'author-1', count: 5 }]),
    });
    const portfolioProjectRepo = createMockProjectRepo({
      getCategoryDistribution: vi.fn().mockResolvedValue([{ term: 'Bridal', count: 9 }]),
    });
    const profileRepo = createMockProfileRepo({
      getSkillDistribution: vi.fn().mockResolvedValue([{ term: 'Draping', count: 12 }]),
    });
    const aiAnalysisRepo = createMockAiAnalysisRepo({
      getFieldDistribution: vi.fn().mockResolvedValue([{ term: 'red', count: 3 }]),
    });
    const userRepo = createMockUserRepo({ countCreatedBetween: vi.fn().mockResolvedValue(2) });
    const communityMetricsRepo = createMockCommunityMetricsRepo({
      upsert: vi.fn().mockImplementation((fields) => Promise.resolve(makeCommunityMetrics(fields))),
    });
    const service = buildService({ postRepo, portfolioProjectRepo, profileRepo, aiAnalysisRepo, userRepo, communityMetricsRepo });

    const result = await service.refreshCommunityMetrics();

    expect(result.trendingPosts).toEqual([{ postId: 'post-1', trendingScore: 42 }]);
    expect(result.mostActiveDesignerIds).toEqual(['author-1']);
    expect(result.popularCategories).toEqual([{ term: 'Bridal', count: 9 }]);
    expect(result.popularSkills).toEqual([{ term: 'Draping', count: 12 }]);
    expect(result.growthByWeek).toHaveLength(12);
    // The mock returns 2 for every countCreatedBetween call: a baseline of 2 (users before the
    // first bucket) plus 2 more for each of the 12 trailing weeks = 2 + 12*2 = 26.
    expect(result.growthByWeek.at(-1)?.cumulativeUsers).toBe(26);
  });
});

describe('MetricsAggregatorService snapshot freshness', () => {
  it('treats a closed (past) bucket as permanently fresh regardless of computedAt', async () => {
    const closedWeekStart = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000); // 3 weeks ago — definitely closed
    const existing = makeSnapshot({
      period: 'week',
      periodStart: closedWeekStart,
      computedAt: new Date(0), // ancient, would normally be stale
    });
    const snapshotRepo = createMockSnapshotRepo({ findOne: vi.fn().mockResolvedValue(existing) });
    const portfolioMetricsRepo = createMockPortfolioMetricsRepo();
    const service = buildService({ snapshotRepo, portfolioMetricsRepo });

    const result = await service.getSnapshot('designer', OWNER_ID, 'week', closedWeekStart);

    expect(result).toBe(existing);
    expect(snapshotRepo.upsert).not.toHaveBeenCalled();
    expect(portfolioMetricsRepo.findByOwner).not.toHaveBeenCalled();
  });

  it('rebuilds a stale in-progress (current) bucket from live totals', async () => {
    const now = new Date();
    const existing = makeSnapshot({
      period: 'week',
      periodStart: now,
      computedAt: new Date(now.getTime() - 60 * 60 * 1000), // stale within the current, still-open bucket
    });
    const snapshotRepo = createMockSnapshotRepo({
      findOne: vi.fn().mockResolvedValue(existing),
      upsert: vi.fn().mockResolvedValue(makeSnapshot()),
    });
    const portfolioMetricsRepo = createMockPortfolioMetricsRepo({
      upsert: vi.fn().mockImplementation((_id, fields) => Promise.resolve(makePortfolioMetrics(fields))),
    });
    const service = buildService({ snapshotRepo, portfolioMetricsRepo });

    await service.getSnapshot('designer', OWNER_ID, 'week', now);

    expect(snapshotRepo.upsert).toHaveBeenCalledOnce();
  });
});

describe('MetricsAggregatorService.getTrailingSnapshots', () => {
  it('ensures the current bucket exists, then returns trailing snapshots oldest-first', async () => {
    const older = makeSnapshot({ periodStart: new Date('2026-01-01') });
    const newer = makeSnapshot({ periodStart: new Date('2026-01-08') });
    const snapshotRepo = createMockSnapshotRepo({
      findOne: vi.fn().mockResolvedValue(newer),
      listTrailing: vi.fn().mockResolvedValue([newer, older]), // repo returns newest-first
    });
    const service = buildService({ snapshotRepo });

    const result = await service.getTrailingSnapshots('designer', OWNER_ID, 'week', 8);

    expect(result).toEqual([older, newer]);
  });
});
