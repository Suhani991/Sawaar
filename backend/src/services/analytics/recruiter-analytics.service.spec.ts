import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { RecruiterAnalyticsService } from '@services/analytics/recruiter-analytics.service';
import type { MetricsAggregatorService } from '@services/analytics/metrics-aggregator.service';
import { createMockSearchAnalyticsRepo, makeRecruiterMetrics, makeSnapshot } from '@services/analytics/test-mocks';

const RECRUITER_ID = new Types.ObjectId().toString();

function fakeAggregator(overrides: Partial<MetricsAggregatorService> = {}): MetricsAggregatorService {
  return {
    getRecruiterMetrics: vi.fn().mockResolvedValue(makeRecruiterMetrics()),
    getTrailingSnapshots: vi.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as MetricsAggregatorService;
}

describe('RecruiterAnalyticsService.getAnalytics', () => {
  it('maps cached RecruiterMetrics onto kpis and the hiring funnel', async () => {
    const metrics = makeRecruiterMetrics({
      openJobs: 3,
      applicationsReceived: 20,
      interviewRate: 50,
      hiringFunnel: {
        applied: 5,
        under_review: 5,
        shortlisted: 4,
        interview_scheduled: 3,
        offer_extended: 2,
        accepted: 1,
        rejected: 0,
      },
    });
    const aggregator = fakeAggregator({ getRecruiterMetrics: vi.fn().mockResolvedValue(metrics) });
    const service = new RecruiterAnalyticsService(aggregator, createMockSearchAnalyticsRepo());

    const result = await service.getAnalytics(RECRUITER_ID);

    expect(result.kpis).toMatchObject({ openJobs: 3, applicationsReceived: 20, interviewRate: 50 });
    expect(result.hiringFunnel).toEqual(metrics.hiringFunnel);
  });

  it('reuses SearchAnalytics for "most searched skills"', async () => {
    const searchAnalyticsRepo = createMockSearchAnalyticsRepo({
      listPopular: vi.fn().mockResolvedValue([{ query: 'pattern making', count: 40 }]),
    });
    const service = new RecruiterAnalyticsService(fakeAggregator(), searchAnalyticsRepo);

    const result = await service.getAnalytics(RECRUITER_ID);

    expect(searchAnalyticsRepo.listPopular).toHaveBeenCalledWith('designers', 10);
    expect(result.mostSearchedSkills).toEqual([{ term: 'pattern making', count: 40 }]);
  });

  it('aliases monthlyActivity as hiringTimeline (same underlying series)', async () => {
    const monthlySnapshot = makeSnapshot({ period: 'month', metrics: { applicationsReceived: 9 } });
    const aggregator = fakeAggregator({
      getTrailingSnapshots: vi.fn().mockImplementation((_type, _id, period) =>
        Promise.resolve(period === 'month' ? [monthlySnapshot] : []),
      ),
    });
    const service = new RecruiterAnalyticsService(aggregator, createMockSearchAnalyticsRepo());

    const result = await service.getAnalytics(RECRUITER_ID);

    expect(result.hiringTimeline).toEqual(result.monthlyActivity);
    expect(result.hiringTimeline[0].metrics.applicationsReceived).toBe(9);
  });
});
