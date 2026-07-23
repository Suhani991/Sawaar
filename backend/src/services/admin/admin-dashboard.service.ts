import mongoose from 'mongoose';
import { UserRole } from '@sawaar/shared';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IJobApplicationRepository } from '@interfaces/job-application-repository.interface';
import type { IPostRepository } from '@interfaces/post-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { IMessageRepository } from '@interfaces/message-repository.interface';
import type { INotificationRepository } from '@interfaces/notification-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { IPlatformConfigurationRepository } from '@interfaces/platform-configuration-repository.interface';
import type { IReportRepository } from '@interfaces/report-repository.interface';
import { userRepository } from '@repositories/user.repository';
import { jobRepository } from '@repositories/job.repository';
import { jobApplicationRepository } from '@repositories/job-application.repository';
import { postRepository } from '@repositories/post.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { collaborationRepository } from '@repositories/collaboration.repository';
import { messageRepository } from '@repositories/message.repository';
import { notificationRepository } from '@repositories/notification.repository';
import { aiAnalysisRepository } from '@repositories/ai-image-analysis.repository';
import { platformConfigurationRepository } from '@repositories/platform-configuration.repository';
import { reportRepository } from '@repositories/report.repository';
import { periodStartFor } from '@utils/analytics-time';
import { round2, percentChange } from '@utils/analytics-math';

const DB_STATE_LABELS: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export interface AdminDashboardDto {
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

/**
 * Platform-operator health widgets — distinct from Sprint 15's Analytics
 * dashboards (which are creator-facing insight, per-designer/per-recruiter).
 * Every number here is a cheap `countDocuments` against an existing
 * repository; no new aggregation pipeline exists solely for this dashboard.
 */
export class AdminDashboardService {
  constructor(
    private readonly userRepo: IUserRepository = userRepository,
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly jobApplicationRepo: IJobApplicationRepository = jobApplicationRepository,
    private readonly postRepo: IPostRepository = postRepository,
    private readonly portfolioProjectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly collaborationRepo: ICollaborationRepository = collaborationRepository,
    private readonly messageRepo: IMessageRepository = messageRepository,
    private readonly notificationRepo: INotificationRepository = notificationRepository,
    private readonly aiAnalysisRepo: IAIAnalysisRepository = aiAnalysisRepository,
    private readonly configRepo: IPlatformConfigurationRepository = platformConfigurationRepository,
    private readonly reportRepo: IReportRepository = reportRepository,
  ) {}

  async getDashboard(): Promise<AdminDashboardDto> {
    const now = new Date();
    const startOfToday = periodStartFor('day', now);
    const startOfThisWeek = periodStartFor('week', now);
    const startOfLastWeek = periodStartFor('week', new Date(startOfThisWeek.getTime() - 1));

    const [
      totalUsers,
      activeDesigners,
      activeRecruiters,
      totalJobs,
      openJobs,
      applications,
      communityPosts,
      portfolioUploads,
      collaborations,
      messages,
      notifications,
      aiAnalyses,
      failedAiAnalyses,
      dailyActiveUsers,
      newUsersThisWeek,
      newUsersLastWeek,
      config,
      openReports,
    ] = await Promise.all([
      this.userRepo.count({}),
      this.userRepo.count({ role: UserRole.DESIGNER, isSuspended: false }),
      this.userRepo.count({ role: UserRole.RECRUITER, isSuspended: false }),
      this.jobRepo.count({}),
      this.jobRepo.count({ status: 'open' }),
      this.jobApplicationRepo.countAll(),
      this.postRepo.countAll(),
      this.portfolioProjectRepo.countAll(),
      this.collaborationRepo.countAll(),
      this.messageRepo.countAll(),
      this.notificationRepo.countAll(),
      this.aiAnalysisRepo.countByStatus(),
      this.aiAnalysisRepo.countByStatus('failed'),
      this.userRepo.countActiveSince(startOfToday),
      this.userRepo.countCreatedBetween(startOfThisWeek, now),
      this.userRepo.countCreatedBetween(startOfLastWeek, startOfThisWeek),
      this.configRepo.find(),
      this.reportRepo.countByStatus('open'),
    ]);

    return {
      totalUsers,
      activeDesigners,
      activeRecruiters,
      totalJobs,
      openJobs,
      applications,
      communityPosts,
      portfolioUploads,
      collaborations,
      messages,
      notifications,
      aiAnalyses,
      dailyActiveUsers,
      weeklyGrowth: {
        newUsersThisWeek,
        newUsersLastWeek,
        growthPct: percentChange(newUsersThisWeek, newUsersLastWeek),
      },
      platformHealth: {
        databaseConnected: mongoose.connection.readyState === 1,
        databaseState: DB_STATE_LABELS[mongoose.connection.readyState] ?? 'unknown',
        maintenanceMode: config?.maintenanceMode ?? false,
        aiFailureRate: aiAnalyses > 0 ? round2((failedAiAnalyses / aiAnalyses) * 100) : 0,
        openReports,
      },
    };
  }
}

export const adminDashboardService = new AdminDashboardService();
