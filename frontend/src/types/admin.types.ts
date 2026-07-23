import type { UserRole } from '@/types/auth.types';
import type { ApplicationStatus } from '@/types/job-application.types';

// ---- Dashboard ----

export interface AdminDashboard {
  totalUsers: number;
  activeDesigners: number;
  activeRecruiters: number;
  totalJobs: number;
  openJobs: number;
  applications: number;
  communityPosts: number;
  portfolioUploads: number;
  collaborations: number;
  messages: number;
  notifications: number;
  aiAnalyses: number;
  dailyActiveUsers: number;
  weeklyGrowth: { newUsersThisWeek: number; newUsersLastWeek: number; growthPct: number | null };
  platformHealth: {
    databaseConnected: boolean;
    databaseState: string;
    maintenanceMode: boolean;
    aiFailureRate: number;
    openReports: number;
  };
}

// ---- User Management ----

export interface AdminUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  isSuspended: boolean;
  suspendedReason: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminUserActivity extends AdminUser {
  moderationHistory: Array<{ action: string; note: string | null; createdAt: string }>;
}

export interface AdminUserFilters {
  role?: UserRole;
  isSuspended?: boolean;
  isVerified?: boolean;
  q?: string;
  page?: number;
  limit?: number;
}

// ---- Content Moderation ----

export type ContentTargetType = 'post' | 'comment' | 'portfolioProject' | 'collaboration';
export type ContentModerationAction = 'hide' | 'remove' | 'restore';

export interface ModerationHistoryEntry {
  id: string;
  moderatorId: string;
  action: string;
  note: string | null;
  createdAt: string;
}

export interface ModerationFeedEntry extends ModerationHistoryEntry {
  targetType: ContentTargetType;
  targetId: string;
}

// ---- Job Moderation ----

export interface AdminJobFilters {
  status?: 'open' | 'closed' | 'draft' | 'archived';
  recruiterId?: string;
  category?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export interface AdminApplication {
  id: string;
  jobId: string;
  designerId: string;
  status: ApplicationStatus;
  coverNote: string | null;
  createdAt: string;
}

// ---- Report Management ----

export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export type ReportTargetType = 'user' | 'post' | 'portfolioProject' | 'job' | 'comment';
export type ReportReason = 'spam' | 'harassment' | 'inappropriate_content' | 'fake_profile' | 'other';

export interface AdminReport {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  createdAt: string;
}

// ---- AI Monitoring ----

export interface FailedAnalysis {
  id: string;
  mediaId: string;
  ownerId: string;
  errorMessage: string | null;
  retryCount: number;
  updatedAt: string;
}

export interface AiMonitoring {
  styleSense: { total: number; pending: number; completed: number; failed: number };
  trendPulse: { totalScored: number };
  talentMatch: { totalRecommendations: number };
  styleMentor: { totalTurns: number };
  recentFailures: FailedAnalysis[];
}

// ---- Platform Settings ----

export interface HomepageConfig {
  heroHeadline: string;
  heroSubheadline: string;
  showTrending: boolean;
  showFeaturedDesigners: boolean;
}

export interface AiFeatureToggles {
  styleSense: boolean;
  trendPulse: boolean;
  talentMatch: boolean;
  styleMentor: boolean;
}

export interface PlatformConfiguration {
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  featuredDesignerIds: string[];
  featuredPortfolioProjectIds: string[];
  trendingCategoryOverrides: string[];
  homepageConfig: HomepageConfig;
  aiFeatureToggles: AiFeatureToggles;
  updatedAt: string;
}

export interface UpdatePlatformConfigurationPayload {
  maintenanceMode?: boolean;
  maintenanceMessage?: string | null;
  homepageConfig?: Partial<HomepageConfig>;
  aiFeatureToggles?: Partial<AiFeatureToggles>;
}

// ---- Audit Logs ----

export interface AuditLogEntry {
  id: string;
  adminId: string;
  action: string;
  entityType: string;
  entityId: string | null;
  previousValue: unknown;
  newValue: unknown;
  ipAddress: string | null;
  createdAt: string;
}

export interface AuditLogFilters {
  adminId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  cursor?: string;
  limit?: number;
}
