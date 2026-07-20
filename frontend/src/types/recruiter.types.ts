import type { ApplicationStatus } from '@/types/job-application.types';
import type { DesignerSummary } from '@/types/talentmatch.types';

export interface RecentActivityItem {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  designerId: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface RecruiterDashboard {
  openJobs: number;
  closedJobs: number;
  archivedJobs: number;
  draftJobs: number;
  totalApplicants: number;
  shortlistedCandidates: number;
  recommendedDesigners: number;
  applicationPipeline: Record<ApplicationStatus, number>;
  recentActivity: RecentActivityItem[];
}

export type TrendBucketLabel = '0-20' | '21-40' | '41-60' | '61-80' | '81-100' | 'not_scored';

export interface SkillFrequency {
  skill: string;
  count: number;
}

export interface ActiveDesigner {
  designer: DesignerSummary;
  applicationCount: number;
}

export interface TrendBucket {
  bucket: TrendBucketLabel;
  count: number;
}

export interface JobAnalytics {
  jobViews: number;
  applicationCount: number;
  topSkills: SkillFrequency[];
  averageMatchScore: number | null;
  hiringFunnel: Record<ApplicationStatus, number>;
  mostActiveDesigners: ActiveDesigner[];
  trendPulseDistribution: TrendBucket[];
}
