import type { ApplicationStatus } from '@/types/job-application.types';

export interface RankedTerm {
  term: string;
  count: number;
}

/** One AnalyticsSnapshot bucket, decoded from JSON — `metrics` keys vary by subjectType (designer/recruiter/platform). */
export interface ActivityPoint {
  periodStart: string;
  metrics: Record<string, number>;
}

export type InsightTone = 'positive' | 'neutral' | 'negative';

export interface Insight {
  id: string;
  message: string;
  tone: InsightTone;
  metric: string;
}

export interface DesignerKpis {
  profileViews: number;
  portfolioViews: number;
  likes: number;
  comments: number;
  shares: number;
  bookmarks: number;
  followersCount: number;
  engagementRate: number;
  jobApplications: number;
  collaborationRequests: number;
  acceptedCollaborations: number;
  recruiterProfileVisits: number;
}

export interface DesignerGrowth {
  profileViewsGrowthPct: number | null;
  portfolioViewsGrowthPct: number | null;
  followersGrowthPct: number | null;
}

export interface DesignerAiInsights {
  trendPulseScoreHistory: Array<{ computedAt: string; score: number; confidence: number }>;
  styleSenseCategoryDistribution: RankedTerm[];
  talentMatchSuccessRate: number;
}

export interface DesignerAnalytics {
  kpis: DesignerKpis;
  growth: DesignerGrowth;
  weeklyActivity: ActivityPoint[];
  monthlyActivity: ActivityPoint[];
  aiInsights: DesignerAiInsights;
  insights: Insight[];
}

export interface RecruiterKpis {
  openJobs: number;
  closedJobs: number;
  draftJobs: number;
  archivedJobs: number;
  applicationsReceived: number;
  avgMatchScore: number;
  shortlisted: number;
  interviewed: number;
  offered: number;
  accepted: number;
  rejected: number;
  interviewRate: number;
  offerRate: number;
  acceptanceRate: number;
}

export interface RecruiterAnalytics {
  kpis: RecruiterKpis;
  hiringFunnel: Record<ApplicationStatus, number>;
  topSkills: RankedTerm[];
  topCategories: RankedTerm[];
  mostSearchedSkills: RankedTerm[];
  weeklyActivity: ActivityPoint[];
  monthlyActivity: ActivityPoint[];
  hiringTimeline: ActivityPoint[];
  insights: Insight[];
}

export interface TrendingPostSummary {
  postId: string;
  authorId: string;
  postType: string;
  text: string | null;
  trendingScore: number;
  createdAt: string;
}

export interface DesignerSummaryLite {
  userId: string;
  username: string;
  displayName: string;
  headline: string | null;
  photoUrl: string | null;
}

export interface GrowthPoint {
  periodStart: string;
  newUsers: number;
  cumulativeUsers: number;
}

export interface CommunityAnalytics {
  trendingPosts: TrendingPostSummary[];
  mostActiveDesigners: Array<{ designer: DesignerSummaryLite }>;
  popularCategories: RankedTerm[];
  popularSkills: RankedTerm[];
  trendingColors: RankedTerm[];
  trendingFabrics: RankedTerm[];
  trendingStyles: RankedTerm[];
  topAiTags: RankedTerm[];
  growthByWeek: GrowthPoint[];
  weeklyActivity: ActivityPoint[];
  insights: Insight[];
}

export type ExportFormat = 'csv' | 'pdf';
