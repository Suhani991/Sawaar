import { describe, it, expect, vi } from 'vitest';
import { CommunityAnalyticsService } from '@services/analytics/community-analytics.service';
import type { MetricsAggregatorService } from '@services/analytics/metrics-aggregator.service';
import {
  createMockPostRepo,
  createMockProfileRepo,
  createMockUserRepo,
  makeCommunityMetrics,
} from '@services/analytics/test-mocks';

function fakeAggregator(overrides: Partial<MetricsAggregatorService> = {}): MetricsAggregatorService {
  return {
    getCommunityMetrics: vi.fn().mockResolvedValue(makeCommunityMetrics()),
    getTrailingSnapshots: vi.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as MetricsAggregatorService;
}

describe('CommunityAnalyticsService.getAnalytics', () => {
  it('enriches trendingPosts (bare id+score) with real post content', async () => {
    const metrics = makeCommunityMetrics({
      trendingPosts: [{ postId: 'post-1', trendingScore: 88 }],
    });
    const aggregator = fakeAggregator({ getCommunityMetrics: vi.fn().mockResolvedValue(metrics) });
    const postRepo = createMockPostRepo({
      findById: vi.fn().mockResolvedValue({
        id: 'post-1',
        authorId: { toString: () => 'author-1' },
        postType: 'fashion_showcase',
        text: 'Look at this',
        createdAt: new Date('2026-01-01'),
      }),
    });
    const service = new CommunityAnalyticsService(aggregator, postRepo, createMockProfileRepo(), createMockUserRepo());

    const result = await service.getAnalytics();

    expect(result.trendingPosts).toEqual([
      {
        postId: 'post-1',
        authorId: 'author-1',
        postType: 'fashion_showcase',
        text: 'Look at this',
        trendingScore: 88,
        createdAt: new Date('2026-01-01'),
      },
    ]);
  });

  it('silently drops a trending post reference whose post has since been deleted', async () => {
    const metrics = makeCommunityMetrics({
      trendingPosts: [{ postId: 'deleted-post', trendingScore: 50 }],
    });
    const aggregator = fakeAggregator({ getCommunityMetrics: vi.fn().mockResolvedValue(metrics) });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = new CommunityAnalyticsService(aggregator, postRepo, createMockProfileRepo(), createMockUserRepo());

    const result = await service.getAnalytics();

    expect(result.trendingPosts).toEqual([]);
  });

  it('enriches mostActiveDesignerIds with designer summaries, falling back to UNKNOWN_DESIGNER', async () => {
    const metrics = makeCommunityMetrics({ mostActiveDesignerIds: ['designer-1', 'designer-2'] });
    const aggregator = fakeAggregator({ getCommunityMetrics: vi.fn().mockResolvedValue(metrics) });
    const profileRepo = createMockProfileRepo({
      findByUserIds: vi.fn().mockResolvedValue([
        { userId: { toString: () => 'designer-1' }, displayName: 'Aria Chen', headline: null, photoUrl: null },
      ]),
    });
    const userRepo = createMockUserRepo({
      findByIds: vi.fn().mockResolvedValue([{ id: 'designer-1', username: 'ariachen' }]),
    });
    const service = new CommunityAnalyticsService(aggregator, createMockPostRepo(), profileRepo, userRepo);

    const result = await service.getAnalytics();

    expect(result.mostActiveDesigners[0].designer.displayName).toBe('Aria Chen');
    expect(result.mostActiveDesigners[1].designer.displayName).toBe('Unknown designer');
  });

  it('passes through the ranked lists and growth curve unchanged', async () => {
    const metrics = makeCommunityMetrics({
      popularCategories: [{ term: 'Bridal', count: 9 }],
      growthByWeek: [{ periodStart: new Date('2026-01-01'), newUsers: 2, cumulativeUsers: 10 }],
    });
    const service = new CommunityAnalyticsService(
      fakeAggregator({ getCommunityMetrics: vi.fn().mockResolvedValue(metrics) }),
      createMockPostRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
    );

    const result = await service.getAnalytics();

    expect(result.popularCategories).toEqual(metrics.popularCategories);
    expect(result.growthByWeek).toEqual(metrics.growthByWeek);
  });
});
