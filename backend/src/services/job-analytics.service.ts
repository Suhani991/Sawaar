import type { ApplicationStatus } from '@models/job-application.model';
import type { IJobApplicationRepository } from '@interfaces/job-application-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import { jobApplicationRepository } from '@repositories/job-application.repository';
import { jobRepository } from '@repositories/job.repository';
import { profileRepository } from '@repositories/profile.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { userRepository } from '@repositories/user.repository';
import { enrichDesigners, UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';
import { assertOwnership } from '@services/validation.service';
import { ApiError } from '@utils/ApiError';

const MOST_ACTIVE_DESIGNERS_LIMIT = 10;
const TOP_SKILLS_LIMIT = 10;
/** Applications sampled per analytics call to build the TrendPulse distribution — bounded so a popular job never triggers hundreds of portfolio fetches in one request. */
const TREND_DISTRIBUTION_SAMPLE_SIZE = 200;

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

export interface AnalyticsDto {
  /** Scoped to a single job when `jobId` is given, otherwise summed/aggregated across every job the recruiter owns. */
  jobViews: number;
  applicationCount: number;
  topSkills: SkillFrequency[];
  averageMatchScore: number | null;
  hiringFunnel: Record<ApplicationStatus, number>;
  mostActiveDesigners: ActiveDesigner[];
  trendPulseDistribution: TrendBucket[];
}

const TREND_BUCKETS: Array<{ label: TrendBucketLabel; min: number; max: number }> = [
  { label: '0-20', min: 0, max: 20 },
  { label: '21-40', min: 21, max: 40 },
  { label: '41-60', min: 41, max: 60 },
  { label: '61-80', min: 61, max: 80 },
  { label: '81-100', min: 81, max: 100 },
];

function bucketForScore(score: number): TrendBucketLabel {
  const match = TREND_BUCKETS.find((bucket) => score >= bucket.min && score <= bucket.max);
  return match?.label ?? '81-100';
}

/**
 * Live Mongo aggregation, not a materialized view — see Sprint 10's design
 * notes: this project has no cron/job-queue infrastructure, so
 * `docs/BACKEND_SPEC.md § 1.20`'s "nightly refresh" plan is deliberately
 * replaced with always-fresh, always-small (scoped to one recruiter's own
 * jobs) queries instead of introducing new infrastructure for a dashboard.
 */
export class JobAnalyticsService {
  constructor(
    private readonly applicationRepo: IJobApplicationRepository = jobApplicationRepository,
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly portfolioProjectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly userRepo: IUserRepository = userRepository,
  ) {}

  async getAnalytics(recruiterId: string, jobId?: string): Promise<AnalyticsDto> {
    const jobs = jobId ? [await this.requireOwnedJob(recruiterId, jobId)] : await this.jobRepo.listAllByRecruiter(recruiterId);
    const jobIds = jobs.map((job) => job.id as string);

    const [applicationCount, hiringFunnel, averageMatchScore, topApplicants] = await Promise.all([
      this.applicationRepo.countByJobIds(jobIds),
      this.applicationRepo.countByStatusForJobs(jobIds),
      this.applicationRepo.averageMatchScoreForJobs(jobIds),
      this.applicationRepo.topApplicantsForJobs(jobIds, MOST_ACTIVE_DESIGNERS_LIMIT),
    ]);

    const designers = await enrichDesigners(
      topApplicants.map((row) => row.designerId),
      this.profileRepo,
      this.userRepo,
    );

    const mostActiveDesigners: ActiveDesigner[] = topApplicants.map((row) => ({
      designer: designers.get(row.designerId) ?? UNKNOWN_DESIGNER,
      applicationCount: row.applicationCount,
    }));

    const jobViews = jobs.reduce((sum, job) => sum + job.viewsCount, 0);
    const topSkills = this.computeTopSkills(jobs);
    const trendPulseDistribution = await this.computeTrendDistribution(jobIds);

    return {
      jobViews,
      applicationCount,
      topSkills,
      averageMatchScore,
      hiringFunnel,
      mostActiveDesigners,
      trendPulseDistribution,
    };
  }

  private computeTopSkills(jobs: Array<{ requiredSkills: string[]; preferredSkills: string[] }>): SkillFrequency[] {
    const counts = new Map<string, number>();
    for (const job of jobs) {
      for (const skill of [...job.requiredSkills, ...job.preferredSkills]) {
        counts.set(skill, (counts.get(skill) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, TOP_SKILLS_LIMIT);
  }

  private async computeTrendDistribution(jobIds: string[]): Promise<TrendBucket[]> {
    const base = new Map<TrendBucketLabel, number>([
      ['0-20', 0],
      ['21-40', 0],
      ['41-60', 0],
      ['61-80', 0],
      ['81-100', 0],
      ['not_scored', 0],
    ]);

    const applications = await this.applicationRepo.listByJobIds(jobIds, TREND_DISTRIBUTION_SAMPLE_SIZE);
    const designerIds = Array.from(new Set(applications.map((app) => app.designerId.toString())));

    const perDesignerAvg = await Promise.all(
      designerIds.map(async (designerId) => {
        const projects = await this.portfolioProjectRepo.findAllByOwner(designerId);
        const scored = projects.filter((project) => project.latestTrendScore);
        if (scored.length === 0) {
          return null;
        }
        const sum = scored.reduce((acc, project) => acc + (project.latestTrendScore?.score ?? 0), 0);
        return sum / scored.length;
      }),
    );

    for (const avg of perDesignerAvg) {
      const label = avg === null ? 'not_scored' : bucketForScore(avg);
      base.set(label, (base.get(label) ?? 0) + 1);
    }

    return Array.from(base.entries()).map(([bucket, count]) => ({ bucket, count }));
  }

  private async requireOwnedJob(recruiterId: string, jobId: string) {
    const job = await this.jobRepo.findById(jobId);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    assertOwnership(job.recruiterId, recruiterId);
    return job;
  }
}

export const jobAnalyticsService = new JobAnalyticsService();
