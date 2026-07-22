import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AnalyticsPage } from '@pages/AnalyticsPage';
import { analyticsApi } from '@/api/analytics.api';
import type { CommunityAnalytics, DesignerAnalytics, RecruiterAnalytics } from '@/types/analytics.types';

let mockRole: 'designer' | 'recruiter' = 'designer';

vi.mock('@hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1', role: mockRole }, isAuthenticated: true, isLoading: false }),
}));

vi.mock('@/api/analytics.api', () => ({
  analyticsApi: {
    getDesignerAnalytics: vi.fn(),
    getRecruiterAnalytics: vi.fn(),
    getCommunityAnalytics: vi.fn(),
    exportDesignerAnalytics: vi.fn(),
    exportRecruiterAnalytics: vi.fn(),
    exportCommunityAnalytics: vi.fn(),
  },
}));

const designerAnalytics: DesignerAnalytics = {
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
  aiInsights: { trendPulseScoreHistory: [], styleSenseCategoryDistribution: [], talentMatchSuccessRate: 0 },
  insights: [{ id: 'a', message: 'Keep building your portfolio.', tone: 'neutral', metric: 'none' }],
};

const recruiterAnalytics: RecruiterAnalytics = {
  kpis: {
    openJobs: 2,
    closedJobs: 0,
    draftJobs: 0,
    archivedJobs: 0,
    applicationsReceived: 5,
    avgMatchScore: 70,
    shortlisted: 1,
    interviewed: 0,
    offered: 0,
    accepted: 0,
    rejected: 0,
    interviewRate: 20,
    offerRate: 0,
    acceptanceRate: 0,
  },
  hiringFunnel: {
    applied: 5,
    under_review: 0,
    shortlisted: 1,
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
  insights: [],
};

const communityAnalytics: CommunityAnalytics = {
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
  insights: [],
};

function renderPage() {
  return render(
    <MemoryRouter>
      <AnalyticsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(analyticsApi.getDesignerAnalytics).mockResolvedValue(designerAnalytics);
  vi.mocked(analyticsApi.getRecruiterAnalytics).mockResolvedValue(recruiterAnalytics);
  vi.mocked(analyticsApi.getCommunityAnalytics).mockResolvedValue(communityAnalytics);
});

describe('AnalyticsPage', () => {
  it("defaults to the designer's own dashboard for a designer account", async () => {
    mockRole = 'designer';
    renderPage();
    await waitFor(() => expect(analyticsApi.getDesignerAnalytics).toHaveBeenCalledOnce());
    expect(analyticsApi.getRecruiterAnalytics).not.toHaveBeenCalled();
    expect(await screen.findByText('Keep building your portfolio.')).toBeInTheDocument();
  });

  it("defaults to the recruiter's own dashboard for a recruiter account", async () => {
    mockRole = 'recruiter';
    renderPage();
    await waitFor(() => expect(analyticsApi.getRecruiterAnalytics).toHaveBeenCalledOnce());
    expect(analyticsApi.getDesignerAnalytics).not.toHaveBeenCalled();
    expect(await screen.findByText('Open Jobs')).toBeInTheDocument();
  });

  it('fetches Community analytics lazily, only once the Community tab is activated', async () => {
    mockRole = 'designer';
    renderPage();
    await waitFor(() => expect(analyticsApi.getDesignerAnalytics).toHaveBeenCalledOnce());
    expect(analyticsApi.getCommunityAnalytics).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Community' }));

    await waitFor(() => expect(analyticsApi.getCommunityAnalytics).toHaveBeenCalledOnce());
    expect(await screen.findByText('Community Growth')).toBeInTheDocument();
  });

  it('shows an error message when the dashboard fails to load', async () => {
    mockRole = 'designer';
    vi.mocked(analyticsApi.getDesignerAnalytics).mockRejectedValue(new Error('network down'));
    renderPage();
    expect(await screen.findByText('Could not load analytics.')).toBeInTheDocument();
  });
});
