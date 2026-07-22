import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { DesignerAnalyticsService } from '@services/analytics/designer-analytics.service';
import type { MetricsAggregatorService } from '@services/analytics/metrics-aggregator.service';
import {
  createMockProjectRepo,
  createMockJobApplicationRepo,
  createMockTrendHistoryRepo,
  makePortfolioMetrics,
  makeSnapshot,
} from '@services/analytics/test-mocks';

const OWNER_ID = new Types.ObjectId().toString();

function fakeAggregator(overrides: Partial<MetricsAggregatorService> = {}): MetricsAggregatorService {
  return {
    getPortfolioMetrics: vi.fn().mockResolvedValue(makePortfolioMetrics()),
    getTrailingSnapshots: vi.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as MetricsAggregatorService;
}

describe('DesignerAnalyticsService.getAnalytics', () => {
  it('maps cached PortfolioMetrics totals onto the KPI section', async () => {
    const metrics = makePortfolioMetrics({
      totalProfileViews: 100,
      totalPortfolioViews: 400,
      totalLikes: 50,
      engagementRate: 12.5,
      followersCount: 20,
    });
    const aggregator = fakeAggregator({ getPortfolioMetrics: vi.fn().mockResolvedValue(metrics) });
    const service = new DesignerAnalyticsService(aggregator, createMockTrendHistoryRepo(), createMockProjectRepo(), createMockJobApplicationRepo());

    const result = await service.getAnalytics(OWNER_ID);

    expect(result.kpis).toMatchObject({
      profileViews: 100,
      portfolioViews: 400,
      likes: 50,
      engagementRate: 12.5,
      followersCount: 20,
    });
  });

  it('computes week-over-week growth from the two most recent weekly snapshots', async () => {
    const previousWeek = makeSnapshot({ metrics: { totalPortfolioViews: 100, totalProfileViews: 10, followersCount: 5 } });
    const latestWeek = makeSnapshot({ metrics: { totalPortfolioViews: 150, totalProfileViews: 10, followersCount: 5 } });
    const aggregator = fakeAggregator({
      getTrailingSnapshots: vi.fn().mockResolvedValue([previousWeek, latestWeek]),
    });
    const service = new DesignerAnalyticsService(aggregator, createMockTrendHistoryRepo(), createMockProjectRepo(), createMockJobApplicationRepo());

    const result = await service.getAnalytics(OWNER_ID);

    expect(result.growth.portfolioViewsGrowthPct).toBe(50);
    expect(result.growth.profileViewsGrowthPct).toBe(0);
  });

  it('returns null growth when there are fewer than two snapshots to compare', async () => {
    const aggregator = fakeAggregator({
      getTrailingSnapshots: vi.fn().mockResolvedValue([makeSnapshot()]),
    });
    const service = new DesignerAnalyticsService(aggregator, createMockTrendHistoryRepo(), createMockProjectRepo(), createMockJobApplicationRepo());

    const result = await service.getAnalytics(OWNER_ID);

    expect(result.growth.portfolioViewsGrowthPct).toBeNull();
  });

  it('tallies the designer\'s own project categories for the StyleSense distribution', async () => {
    const projectRepo = createMockProjectRepo({
      findAllByOwner: vi.fn().mockResolvedValue([
        { category: 'Bridal' },
        { category: 'Bridal' },
        { category: 'Streetwear' },
      ]),
    });
    const service = new DesignerAnalyticsService(fakeAggregator(), createMockTrendHistoryRepo(), projectRepo, createMockJobApplicationRepo());

    const result = await service.getAnalytics(OWNER_ID);

    expect(result.aiInsights.styleSenseCategoryDistribution[0]).toEqual({ term: 'Bridal', count: 2 });
  });

  it('computes talentMatchSuccessRate as accepted / total applications', async () => {
    const jobApplicationRepo = createMockJobApplicationRepo({
      countByStatusForDesigner: vi.fn().mockResolvedValue({
        applied: 1,
        under_review: 1,
        shortlisted: 0,
        interview_scheduled: 0,
        offer_extended: 0,
        accepted: 2,
        rejected: 1,
      }),
    });
    const service = new DesignerAnalyticsService(fakeAggregator(), createMockTrendHistoryRepo(), createMockProjectRepo(), jobApplicationRepo);

    const result = await service.getAnalytics(OWNER_ID);

    // total = 5, accepted = 2 -> 40%
    expect(result.aiInsights.talentMatchSuccessRate).toBe(40);
  });

  it('returns the TrendPulse score history oldest-first', async () => {
    const trendHistoryRepo = createMockTrendHistoryRepo({
      listByOwner: vi.fn().mockResolvedValue([
        { computedAt: new Date('2026-02-01'), overallScore: 80, confidence: 90 },
        { computedAt: new Date('2026-01-01'), overallScore: 70, confidence: 85 },
      ]),
    });
    const service = new DesignerAnalyticsService(fakeAggregator(), trendHistoryRepo, createMockProjectRepo(), createMockJobApplicationRepo());

    const result = await service.getAnalytics(OWNER_ID);

    expect(result.aiInsights.trendPulseScoreHistory.map((h) => h.score)).toEqual([70, 80]);
  });
});
