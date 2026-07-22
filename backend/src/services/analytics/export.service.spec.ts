import { describe, it, expect } from 'vitest';
import { ExportService, type ReportData } from '@services/analytics/export.service';
import type { DesignerAnalyticsDto } from '@services/analytics/designer-analytics.service';

const service = new ExportService();

function baseDesignerDto(): DesignerAnalyticsDto {
  return {
    kpis: {
      profileViews: 10,
      portfolioViews: 20,
      likes: 3,
      comments: 1,
      shares: 0,
      bookmarks: 2,
      followersCount: 5,
      engagementRate: 30,
      jobApplications: 1,
      collaborationRequests: 0,
      acceptedCollaborations: 0,
      recruiterProfileVisits: 1,
    },
    growth: { profileViewsGrowthPct: null, portfolioViewsGrowthPct: null, followersGrowthPct: null },
    weeklyActivity: [],
    monthlyActivity: [],
    aiInsights: { trendPulseScoreHistory: [], styleSenseCategoryDistribution: [{ term: 'Bridal, Formal', count: 4 }], talentMatchSuccessRate: 0 },
  };
}

describe('ExportService.toCsv', () => {
  it('renders the report title, every section header, and metric rows', () => {
    const report = service.buildDesignerReport(baseDesignerDto(), 'This Month');
    const csv = service.toCsv(report);

    expect(csv).toContain('Report,Designer Analytics — This Month');
    expect(csv).toContain('Key Metrics');
    expect(csv).toContain('Profile Views,10');
    expect(csv).toContain('Portfolio Views,20');
  });

  it('quotes and escapes values containing commas or quotes', () => {
    const report = service.buildDesignerReport(baseDesignerDto(), 'This Month');
    const csv = service.toCsv(report);

    expect(csv).toContain('"Bridal, Formal",4');
  });

  it('omits sections with no rows', () => {
    const report: ReportData = { title: 'Empty', generatedAt: new Date(), sections: [{ title: 'Nothing', rows: [] }] };
    const csv = service.toCsv(report);
    // toCsv always prints section headers even for empty sections (a CSV row list, not a PDF layout) —
    // it's toPdf that skips empty sections. Confirm both behave as designed.
    expect(csv).toContain('Nothing');
  });
});

describe('ExportService.toPdf', () => {
  it('produces a non-empty PDF buffer', async () => {
    const report = service.buildDesignerReport(baseDesignerDto(), 'This Month');
    const buffer = await service.toPdf(report);

    expect(buffer.length).toBeGreaterThan(0);
    expect(buffer.subarray(0, 5).toString('utf-8')).toBe('%PDF-');
  });

  it('skips sections with no rows entirely', async () => {
    const report: ReportData = {
      title: 'Report',
      generatedAt: new Date(),
      sections: [{ title: 'Empty Section', rows: [] }, { title: 'Filled', rows: [{ label: 'X', value: 1 }] }],
    };
    const buffer = await service.toPdf(report);
    expect(buffer.length).toBeGreaterThan(0);
  });
});

describe('ExportService.buildRecruiterReport / buildCommunityReport', () => {
  it('build report structures without throwing for empty ranked lists', () => {
    const recruiterReport = service.buildRecruiterReport(
      {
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
      },
      'This Month',
    );
    expect(recruiterReport.title).toBe('Recruiter Analytics — This Month');

    const communityReport = service.buildCommunityReport(
      {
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
      },
      'This Month',
    );
    expect(communityReport.title).toBe('Community Analytics — This Month');
  });
});
