import type { ApplicationStatus } from '@models/job-application.model';
import type { JobDocument } from '@models/job.model';
import type { IJobApplicationRepository } from '@interfaces/job-application-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IJobRecommendationRepository } from '@interfaces/job-recommendation-repository.interface';
import { jobApplicationRepository } from '@repositories/job-application.repository';
import { jobRepository } from '@repositories/job.repository';
import { jobRecommendationRepository } from '@repositories/job-recommendation.repository';

const RECENT_ACTIVITY_LIMIT = 10;

export interface RecentActivityItem {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  designerId: string;
  status: ApplicationStatus;
  createdAt: Date;
}

export interface RecruiterDashboardDto {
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

/**
 * Live-aggregated, not a nightly materialized view — see job-analytics.service.ts's
 * module doc for why (no cron infra in this project). Scoped entirely to
 * `{recruiterId: <this recruiter>}` so every query stays small regardless of
 * platform-wide data volume.
 */
export class RecruiterDashboardService {
  constructor(
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly applicationRepo: IJobApplicationRepository = jobApplicationRepository,
    private readonly recommendationRepo: IJobRecommendationRepository = jobRecommendationRepository,
  ) {}

  async getDashboard(recruiterId: string): Promise<RecruiterDashboardDto> {
    const jobs = await this.jobRepo.listAllByRecruiter(recruiterId);
    const jobIds = jobs.map((job) => job.id as string);
    const jobTitleById = new Map(jobs.map((job) => [job.id as string, job.title]));

    const [totalApplicants, applicationPipeline, recommendedDesigners, recentApplications] = await Promise.all([
      this.applicationRepo.countByJobIds(jobIds),
      this.applicationRepo.countByStatusForJobs(jobIds),
      this.recommendationRepo.countFreshByJobs(jobIds),
      this.applicationRepo.listByJobIds(jobIds, RECENT_ACTIVITY_LIMIT),
    ]);

    return {
      ...this.countByStatus(jobs),
      totalApplicants,
      shortlistedCandidates: applicationPipeline.shortlisted,
      recommendedDesigners,
      applicationPipeline,
      recentActivity: recentApplications.map((app) => ({
        applicationId: app.id as string,
        jobId: app.jobId.toString(),
        jobTitle: jobTitleById.get(app.jobId.toString()) ?? 'Unknown job',
        designerId: app.designerId.toString(),
        status: app.status,
        createdAt: app.createdAt,
      })),
    };
  }

  private countByStatus(jobs: JobDocument[]): {
    openJobs: number;
    closedJobs: number;
    archivedJobs: number;
    draftJobs: number;
  } {
    return {
      openJobs: jobs.filter((job) => job.status === 'open').length,
      closedJobs: jobs.filter((job) => job.status === 'closed').length,
      archivedJobs: jobs.filter((job) => job.status === 'archived').length,
      draftJobs: jobs.filter((job) => job.status === 'draft').length,
    };
  }
}

export const recruiterDashboardService = new RecruiterDashboardService();
