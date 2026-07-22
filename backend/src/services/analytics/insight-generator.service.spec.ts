import { describe, it, expect } from 'vitest';
import { InsightGeneratorService } from '@services/analytics/insight-generator.service';
import type { DesignerAnalyticsDto } from '@services/analytics/designer-analytics.service';
import type { RecruiterAnalyticsDto } from '@services/analytics/recruiter-analytics.service';
import type { CommunityAnalyticsDto } from '@services/analytics/community-analytics.service';

const service = new InsightGeneratorService();

function baseDesignerDto(overrides: Partial<DesignerAnalyticsDto> = {}): DesignerAnalyticsDto {
  return {
    kpis: {
      profileViews: 0,
      portfolioViews: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      bookmarks: 0,
      followersCount: 0,
      engagementRate: 0,
      jobApplications: 0,
      collaborationRequests: 0,
      acceptedCollaborations: 0,
      recruiterProfileVisits: 0,
    },
    growth: { profileViewsGrowthPct: null, portfolioViewsGrowthPct: null, followersGrowthPct: null },
    weeklyActivity: [],
    monthlyActivity: [],
    aiInsights: { trendPulseScoreHistory: [], styleSenseCategoryDistribution: [], talentMatchSuccessRate: 0 },
    ...overrides,
  };
}

function baseRecruiterDto(overrides: Partial<RecruiterAnalyticsDto> = {}): RecruiterAnalyticsDto {
  return {
    kpis: {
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
    },
    hiringFunnel: {
      applied: 0,
      under_review: 0,
      shortlisted: 0,
      interview_scheduled: 0,
      offer_extended: 0,
      accepted: 0,
      rejected: 0,
    },
    topSkills: [],
    topCategories: [],
    mostSearchedSkills: [],
    weeklyActivity: [],
    monthlyActivity: [],
    hiringTimeline: [],
    ...overrides,
  };
}

function baseCommunityDto(overrides: Partial<CommunityAnalyticsDto> = {}): CommunityAnalyticsDto {
  return {
    trendingPosts: [],
    mostActiveDesigners: [],
    popularCategories: [],
    popularSkills: [],
    trendingColors: [],
    trendingFabrics: [],
    trendingStyles: [],
    topAiTags: [],
    growthByWeek: [],
    weeklyActivity: [],
    ...overrides,
  };
}

describe('InsightGeneratorService.generateForDesigner', () => {
  it('falls back to a single encouraging message when there is nothing to report', () => {
    const insights = service.generateForDesigner(baseDesignerDto());
    expect(insights).toHaveLength(1);
    expect(insights[0].metric).toBe('none');
  });

  it('reports positive growth with the correct sign and tone', () => {
    const dto = baseDesignerDto({ growth: { portfolioViewsGrowthPct: 25, profileViewsGrowthPct: null, followersGrowthPct: null } });
    const insights = service.generateForDesigner(dto);
    const growthInsight = insights.find((i) => i.metric === 'portfolioViews');
    expect(growthInsight?.tone).toBe('positive');
    expect(growthInsight?.message).toContain('increased by 25%');
  });

  it('reports negative growth with the correct sign and tone', () => {
    const dto = baseDesignerDto({ growth: { portfolioViewsGrowthPct: -10, profileViewsGrowthPct: null, followersGrowthPct: null } });
    const insights = service.generateForDesigner(dto);
    const growthInsight = insights.find((i) => i.metric === 'portfolioViews');
    expect(growthInsight?.tone).toBe('negative');
    expect(growthInsight?.message).toContain('decreased by 10%');
  });

  it('omits a growth insight when there is no baseline to compare against (null)', () => {
    const dto = baseDesignerDto({ growth: { portfolioViewsGrowthPct: null, profileViewsGrowthPct: null, followersGrowthPct: null } });
    const insights = service.generateForDesigner(dto);
    expect(insights.find((i) => i.metric === 'portfolioViews')).toBeUndefined();
  });

  it('surfaces a TrendPulse score improvement between the two latest analyses', () => {
    const dto = baseDesignerDto({
      aiInsights: {
        trendPulseScoreHistory: [
          { computedAt: new Date('2026-01-01'), score: 60, confidence: 80 },
          { computedAt: new Date('2026-02-01'), score: 75, confidence: 85 },
        ],
        styleSenseCategoryDistribution: [],
        talentMatchSuccessRate: 0,
      },
    });
    const insights = service.generateForDesigner(dto);
    const trendInsight = insights.find((i) => i.metric === 'trendPulseScore');
    expect(trendInsight?.tone).toBe('positive');
    expect(trendInsight?.message).toContain('improved by 15 points');
  });
});

describe('InsightGeneratorService.generateForRecruiter', () => {
  it('falls back when there is no hiring activity yet', () => {
    const insights = service.generateForRecruiter(baseRecruiterDto());
    expect(insights).toHaveLength(1);
    expect(insights[0].metric).toBe('none');
  });

  it('reports interview/offer rates once applications exist', () => {
    const dto = baseRecruiterDto({
      kpis: { ...baseRecruiterDto().kpis, applicationsReceived: 10, interviewRate: 40, offerRate: 20 },
    });
    const insights = service.generateForRecruiter(dto);
    expect(insights.some((i) => i.metric === 'interviewRate' && i.message.includes('40%'))).toBe(true);
    expect(insights.some((i) => i.metric === 'offerRate' && i.message.includes('20%'))).toBe(true);
  });
});

describe('InsightGeneratorService.generateForCommunity', () => {
  it('reports signup growth deceleration with a negative tone', () => {
    const dto = baseCommunityDto({
      growthByWeek: [
        { periodStart: new Date('2026-01-01'), newUsers: 20, cumulativeUsers: 100 },
        { periodStart: new Date('2026-01-08'), newUsers: 10, cumulativeUsers: 110 },
      ],
    });
    const insights = service.generateForCommunity(dto);
    const signupInsight = insights.find((i) => i.metric === 'newUsers');
    expect(signupInsight?.tone).toBe('negative');
  });

  it('calls out the top popular category', () => {
    const dto = baseCommunityDto({ popularCategories: [{ term: 'Bridal', count: 20 }] });
    const insights = service.generateForCommunity(dto);
    expect(insights.some((i) => i.message.includes('Bridal'))).toBe(true);
  });
});
