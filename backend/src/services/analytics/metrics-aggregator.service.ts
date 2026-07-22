import { Types } from 'mongoose';
import type { PortfolioMetricsDocument } from '@models/portfolio-metrics.model';
import type { RecruiterMetricsDocument, IRankedTerm } from '@models/recruiter-metrics.model';
import type { CommunityMetricsDocument, IGrowthPoint } from '@models/community-metrics.model';
import type {
  AnalyticsSnapshotDocument,
  AnalyticsPeriod,
  AnalyticsSubjectType,
} from '@models/analytics-snapshot.model';

import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IPostRepository } from '@interfaces/post-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IJobApplicationRepository } from '@interfaces/job-application-repository.interface';
import type { ICollaborationInvitationRepository } from '@interfaces/collaboration-invitation-repository.interface';
import type { ISearchHistoryRepository } from '@interfaces/search-history-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { IPortfolioMetricsRepository, PortfolioMetricsFields } from '@interfaces/portfolio-metrics-repository.interface';
import type { IRecruiterMetricsRepository, RecruiterMetricsFields } from '@interfaces/recruiter-metrics-repository.interface';
import type { ICommunityMetricsRepository, CommunityMetricsFields } from '@interfaces/community-metrics-repository.interface';
import type { IAnalyticsSnapshotRepository } from '@interfaces/analytics-snapshot-repository.interface';

import { profileRepository } from '@repositories/profile.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { postRepository } from '@repositories/post.repository';
import { jobRepository } from '@repositories/job.repository';
import { jobApplicationRepository } from '@repositories/job-application.repository';
import { collaborationInvitationRepository } from '@repositories/collaboration-invitation.repository';
import { searchHistoryRepository } from '@repositories/search-history.repository';
import { userRepository } from '@repositories/user.repository';
import { aiAnalysisRepository } from '@repositories/ai-image-analysis.repository';
import { portfolioMetricsRepository } from '@repositories/portfolio-metrics.repository';
import { recruiterMetricsRepository } from '@repositories/recruiter-metrics.repository';
import { communityMetricsRepository } from '@repositories/community-metrics.repository';
import { analyticsSnapshotRepository } from '@repositories/analytics-snapshot.repository';

import { jobAnalyticsService, type JobAnalyticsService } from '@services/job-analytics.service';
import { recruiterDashboardService, type RecruiterDashboardService } from '@services/recruiter-dashboard.service';
import { periodStartFor, periodEndFor, trailingPeriodStarts } from '@utils/analytics-time';

const TOP_N = 10;
/** How long a cached totals row (PortfolioMetrics/RecruiterMetrics/CommunityMetrics) is served without recomputation — mirrors TrendPulse's `isFresh` pattern, just with a much shorter window since these aggregate cheap, already-indexed counters rather than calling Gemini. */
const METRICS_FRESHNESS_MS = 15 * 60 * 1000;
/** Trailing window for the community growth curve — ~3 months of weekly buckets. */
const GROWTH_WEEKS = 12;
const EPOCH = new Date(0);

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeTopCategories(jobs: Array<{ category: string }>, limit: number): IRankedTerm[] {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    counts.set(job.category, (counts.get(job.category) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/**
 * Shared aggregation/refresh engine behind every Analytics service (Designer/
 * Recruiter/Community). Two responsibilities:
 *
 *  1. Freshness-checked totals caches (`PortfolioMetrics`/`RecruiterMetrics`/
 *     `CommunityMetrics`) — recomputed lazily on read when stale, same pattern
 *     TrendPulse's `TrendScoreDocument.isFresh` already uses (trendpulse.service.ts),
 *     just with a much shorter freshness window since this is cheap counter
 *     aggregation, not a Gemini call.
 *  2. `AnalyticsSnapshot` time-series buckets, which store a point-in-time
 *     reading of the *cumulative* totals above (not in-range deltas) — period-
 *     over-period change is then just subtraction between two snapshots. A
 *     "closed" bucket (whose `periodEndFor` has already passed) never changes
 *     again and is treated as permanently fresh; only the in-progress current
 *     bucket is re-checked against the freshness window.
 *
 * Recruiter aggregation deliberately reuses `JobAnalyticsService`/
 * `RecruiterDashboardService` (Sprint 10) rather than re-deriving hiring-
 * funnel/match-score numbers from scratch — same "extend, don't duplicate"
 * precedent as everywhere else in this codebase.
 *
 * No cron/job-queue infrastructure exists in this project (see
 * JobAnalyticsService's own module doc), so historical `AnalyticsSnapshot`
 * buckets only exist for periods that were ever "current" while a caller
 * asked for them — there is no backfill of buckets nobody ever queried.
 * Trailing-series charts are sparse until enough real time/traffic
 * accumulates; callers render whatever buckets exist rather than assuming a
 * complete series.
 */
export class MetricsAggregatorService {
  constructor(
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly portfolioProjectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly postRepo: IPostRepository = postRepository,
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly jobApplicationRepo: IJobApplicationRepository = jobApplicationRepository,
    private readonly collaborationInvitationRepo: ICollaborationInvitationRepository = collaborationInvitationRepository,
    private readonly searchHistoryRepo: ISearchHistoryRepository = searchHistoryRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly aiAnalysisRepo: IAIAnalysisRepository = aiAnalysisRepository,
    private readonly portfolioMetricsRepo: IPortfolioMetricsRepository = portfolioMetricsRepository,
    private readonly recruiterMetricsRepo: IRecruiterMetricsRepository = recruiterMetricsRepository,
    private readonly communityMetricsRepo: ICommunityMetricsRepository = communityMetricsRepository,
    private readonly snapshotRepo: IAnalyticsSnapshotRepository = analyticsSnapshotRepository,
    private readonly jobAnalyticsSvc: JobAnalyticsService = jobAnalyticsService,
    private readonly recruiterDashboardSvc: RecruiterDashboardService = recruiterDashboardService,
  ) {}

  // ---------------------------------------------------------------------
  // PortfolioMetrics (Designer Analytics)
  // ---------------------------------------------------------------------

  async getPortfolioMetrics(ownerId: string): Promise<PortfolioMetricsDocument> {
    const existing = await this.portfolioMetricsRepo.findByOwner(ownerId);
    if (existing && this.isFresh(existing.computedAt)) {
      return existing;
    }
    return this.refreshPortfolioMetrics(ownerId);
  }

  async refreshPortfolioMetrics(ownerId: string): Promise<PortfolioMetricsDocument> {
    const [profile, projectTotals, postTotals, recruiterVisits, jobApplications, collabRequests, acceptedCollabs] =
      await Promise.all([
        this.profileRepo.findByUserId(ownerId),
        this.portfolioProjectRepo.sumEngagementByOwner(ownerId),
        this.postRepo.sumEngagementByAuthor(ownerId),
        this.searchHistoryRepo.countViewsByViewerRole('designer', ownerId, 'recruiter'),
        this.jobApplicationRepo.countByDesigner(ownerId),
        this.collaborationInvitationRepo.countByInvitee(ownerId),
        this.collaborationInvitationRepo.countByInvitee(ownerId, 'accepted'),
      ]);

    const totalPortfolioViews = projectTotals.views + postTotals.views;
    const totalLikes = projectTotals.likes + postTotals.likes;
    const totalComments = projectTotals.comments + postTotals.comments;
    const totalBookmarks = projectTotals.bookmarks + postTotals.bookmarks;
    // PortfolioProject has no shares concept — only Post does.
    const totalShares = postTotals.shares;
    const totalEngagement = totalLikes + totalComments + totalShares + totalBookmarks;
    const engagementRate = totalPortfolioViews > 0 ? round2((totalEngagement / totalPortfolioViews) * 100) : 0;

    const fields: PortfolioMetricsFields = {
      totalProfileViews: profile?.viewsCount ?? 0,
      totalPortfolioViews,
      totalLikes,
      totalComments,
      totalShares,
      totalBookmarks,
      followersCount: profile?.followersCount ?? 0,
      engagementRate,
      recruiterProfileVisits: recruiterVisits,
      jobApplicationsCount: jobApplications,
      collaborationRequestsCount: collabRequests,
      acceptedCollaborationsCount: acceptedCollabs,
      computedAt: new Date(),
    };
    return this.portfolioMetricsRepo.upsert(ownerId, fields);
  }

  // ---------------------------------------------------------------------
  // RecruiterMetrics (Recruiter Analytics)
  // ---------------------------------------------------------------------

  async getRecruiterMetrics(recruiterId: string): Promise<RecruiterMetricsDocument> {
    const existing = await this.recruiterMetricsRepo.findByRecruiter(recruiterId);
    if (existing && this.isFresh(existing.computedAt)) {
      return existing;
    }
    return this.refreshRecruiterMetrics(recruiterId);
  }

  async refreshRecruiterMetrics(recruiterId: string): Promise<RecruiterMetricsDocument> {
    const [dashboard, analytics, jobs] = await Promise.all([
      this.recruiterDashboardSvc.getDashboard(recruiterId),
      this.jobAnalyticsSvc.getAnalytics(recruiterId),
      this.jobRepo.listAllByRecruiter(recruiterId),
    ]);

    const funnel = analytics.hiringFunnel;
    const applicationsReceived = analytics.applicationCount;
    const shortlisted = funnel.shortlisted;
    const interviewed = funnel.interview_scheduled;
    const offered = funnel.offer_extended;
    const accepted = funnel.accepted;
    const rejected = funnel.rejected;

    // The hiring pipeline is linear but `rejected` loses which stage an
    // application was rejected from — "reached shortlist/offer" is therefore
    // approximated from applications currently AT or PAST that stage, not a
    // true historical count. Good enough for a cached rate, not exact audit data.
    const reachedShortlistOrBeyond = shortlisted + interviewed + offered + accepted;
    const reachedOfferOrBeyond = offered + accepted;

    const interviewRate =
      applicationsReceived > 0 ? round2((reachedShortlistOrBeyond / applicationsReceived) * 100) : 0;
    const offerRate = applicationsReceived > 0 ? round2((reachedOfferOrBeyond / applicationsReceived) * 100) : 0;
    const acceptanceRate = reachedOfferOrBeyond > 0 ? round2((accepted / reachedOfferOrBeyond) * 100) : 0;

    const fields: RecruiterMetricsFields = {
      openJobs: dashboard.openJobs,
      closedJobs: dashboard.closedJobs,
      draftJobs: dashboard.draftJobs,
      archivedJobs: dashboard.archivedJobs,
      applicationsReceived,
      avgMatchScore: analytics.averageMatchScore ?? 0,
      shortlisted,
      interviewed,
      offered,
      accepted,
      rejected,
      interviewRate,
      offerRate,
      acceptanceRate,
      hiringFunnel: funnel,
      topSkills: analytics.topSkills.map((s) => ({ term: s.skill, count: s.count })),
      topCategories: computeTopCategories(jobs, TOP_N),
      computedAt: new Date(),
    };
    return this.recruiterMetricsRepo.upsert(recruiterId, fields);
  }

  // ---------------------------------------------------------------------
  // CommunityMetrics (Community Analytics)
  // ---------------------------------------------------------------------

  async getCommunityMetrics(): Promise<CommunityMetricsDocument> {
    const existing = await this.communityMetricsRepo.find();
    if (existing && this.isFresh(existing.computedAt)) {
      return existing;
    }
    return this.refreshCommunityMetrics();
  }

  async refreshCommunityMetrics(): Promise<CommunityMetricsDocument> {
    const [trendingPostDocs, topAuthors, categories, skills, colors, fabrics, styles, keywords, growthByWeek] =
      await Promise.all([
        this.postRepo.listTrending(null, TOP_N),
        this.postRepo.getTopAuthors(TOP_N),
        this.portfolioProjectRepo.getCategoryDistribution(TOP_N),
        this.profileRepo.getSkillDistribution(TOP_N),
        this.aiAnalysisRepo.getFieldDistribution('colorPalette', TOP_N),
        this.aiAnalysisRepo.getFieldDistribution('fabric', TOP_N),
        this.aiAnalysisRepo.getFieldDistribution('style', TOP_N),
        this.aiAnalysisRepo.getFieldDistribution('keywords', TOP_N),
        this.computeGrowthByWeek(GROWTH_WEEKS),
      ]);

    const fields: CommunityMetricsFields = {
      trendingPosts: trendingPostDocs.map((post) => ({
        postId: post.id as string,
        trendingScore: post.trendingScore,
      })),
      // Ranked by published-post volume — posts are the platform's primary
      // activity signal (far higher frequency than portfolio uploads).
      mostActiveDesignerIds: topAuthors.map((a) => a.authorId),
      popularCategories: categories,
      popularSkills: skills,
      trendingColors: colors,
      trendingFabrics: fabrics,
      trendingStyles: styles,
      topAiTags: keywords,
      growthByWeek,
      computedAt: new Date(),
    };
    return this.communityMetricsRepo.upsert(fields);
  }

  private async computeGrowthByWeek(weeks: number): Promise<IGrowthPoint[]> {
    const starts = trailingPeriodStarts('week', weeks); // oldest first
    // Every bucket's newUsers count is independent — fetch the baseline and
    // all `weeks` weekly counts in parallel, then fold them into a running
    // cumulative total in a second, purely in-memory pass.
    const [baseline, ...weeklyCounts] = await Promise.all([
      this.userRepo.countCreatedBetween(EPOCH, starts[0]),
      ...starts.map((periodStart) => this.userRepo.countCreatedBetween(periodStart, periodEndFor('week', periodStart))),
    ]);

    let cumulativeUsers = baseline;
    return starts.map((periodStart, index) => {
      cumulativeUsers += weeklyCounts[index];
      return { periodStart, newUsers: weeklyCounts[index], cumulativeUsers };
    });
  }

  // ---------------------------------------------------------------------
  // AnalyticsSnapshot (time-series backbone)
  // ---------------------------------------------------------------------

  async getSnapshot(
    subjectType: AnalyticsSubjectType,
    subjectId: string | null,
    period: AnalyticsPeriod,
    now: Date = new Date(),
  ): Promise<AnalyticsSnapshotDocument> {
    const periodStart = periodStartFor(period, now);
    const existing = await this.snapshotRepo.findOne(subjectType, subjectId, period, periodStart);
    if (existing && this.isSnapshotFresh(existing, period)) {
      return existing;
    }

    const metrics = await this.buildSnapshotMetrics(subjectType, subjectId);
    return this.snapshotRepo.upsert({
      subjectType,
      subjectId: subjectId ? new Types.ObjectId(subjectId) : null,
      period,
      periodStart,
      metrics,
      computedAt: new Date(),
    });
  }

  /** Ensures the current bucket is captured, then returns whatever trailing buckets exist, oldest first (chronological chart order). */
  async getTrailingSnapshots(
    subjectType: AnalyticsSubjectType,
    subjectId: string | null,
    period: AnalyticsPeriod,
    count: number,
  ): Promise<AnalyticsSnapshotDocument[]> {
    await this.getSnapshot(subjectType, subjectId, period);
    const rows = await this.snapshotRepo.listTrailing(subjectType, subjectId, period, count);
    return rows.slice().reverse();
  }

  private async buildSnapshotMetrics(
    subjectType: AnalyticsSubjectType,
    subjectId: string | null,
  ): Promise<Record<string, number>> {
    if (subjectType === 'designer') {
      const m = await this.refreshPortfolioMetrics(subjectId as string);
      return {
        totalProfileViews: m.totalProfileViews,
        totalPortfolioViews: m.totalPortfolioViews,
        totalLikes: m.totalLikes,
        totalComments: m.totalComments,
        totalShares: m.totalShares,
        totalBookmarks: m.totalBookmarks,
        followersCount: m.followersCount,
        jobApplicationsCount: m.jobApplicationsCount,
        collaborationRequestsCount: m.collaborationRequestsCount,
        acceptedCollaborationsCount: m.acceptedCollaborationsCount,
      };
    }
    if (subjectType === 'recruiter') {
      const m = await this.refreshRecruiterMetrics(subjectId as string);
      return {
        openJobs: m.openJobs,
        applicationsReceived: m.applicationsReceived,
        shortlisted: m.shortlisted,
        interviewed: m.interviewed,
        offered: m.offered,
        accepted: m.accepted,
        rejected: m.rejected,
      };
    }
    const m = await this.refreshCommunityMetrics();
    return {
      trendingPostCount: m.trendingPosts.length,
      activeDesignerCount: m.mostActiveDesignerIds.length,
      cumulativeUsers: m.growthByWeek.at(-1)?.cumulativeUsers ?? 0,
    };
  }

  private isFresh(computedAt: Date): boolean {
    return Date.now() - computedAt.getTime() < METRICS_FRESHNESS_MS;
  }

  private isSnapshotFresh(snapshot: AnalyticsSnapshotDocument, period: AnalyticsPeriod): boolean {
    const bucketEnd = periodEndFor(period, snapshot.periodStart);
    if (bucketEnd.getTime() <= Date.now()) {
      return true; // a closed bucket never changes again
    }
    return this.isFresh(snapshot.computedAt);
  }
}

export const metricsAggregatorService = new MetricsAggregatorService();
