import type { AnalyticsSnapshotDocument } from '@models/analytics-snapshot.model';
import type { ITrendHistoryRepository } from '@interfaces/trend-history-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IJobApplicationRepository } from '@interfaces/job-application-repository.interface';
import { trendHistoryRepository } from '@repositories/trend-history.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { jobApplicationRepository } from '@repositories/job-application.repository';
import {
  metricsAggregatorService,
  type MetricsAggregatorService,
} from '@services/analytics/metrics-aggregator.service';
import { round2, percentChange } from '@utils/analytics-math';

const WEEKLY_WINDOW = 8;
const MONTHLY_WINDOW = 6;
const TREND_HISTORY_LIMIT = 12;
const TOP_N = 10;

export interface ActivityPoint {
  periodStart: Date;
  metrics: Record<string, number>;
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

/** Week-over-week % change, derived from the two most recent weekly snapshots — `null` means no prior-week baseline to compare against. */
export interface DesignerGrowth {
  profileViewsGrowthPct: number | null;
  portfolioViewsGrowthPct: number | null;
  followersGrowthPct: number | null;
}

export interface DesignerAiInsights {
  trendPulseScoreHistory: Array<{ computedAt: Date; score: number; confidence: number }>;
  /** Distribution of the designer's own portfolio project categories — the "StyleSense Category Distribution" KPI. */
  styleSenseCategoryDistribution: Array<{ term: string; count: number }>;
  /** accepted / total submitted applications, 0–100. */
  talentMatchSuccessRate: number;
}

export interface DesignerAnalyticsDto {
  kpis: DesignerKpis;
  growth: DesignerGrowth;
  weeklyActivity: ActivityPoint[];
  monthlyActivity: ActivityPoint[];
  aiInsights: DesignerAiInsights;
}

function toActivityPoint(doc: AnalyticsSnapshotDocument): ActivityPoint {
  return { periodStart: doc.periodStart, metrics: doc.metrics };
}

/**
 * Read-side assembly of the Designer Analytics dashboard — pulls the cached
 * `PortfolioMetrics` totals and `AnalyticsSnapshot` trailing series from
 * `MetricsAggregatorService` (which handles all freshness/refresh logic) and
 * shapes them into the dashboard's KPI/growth/AI-insight sections. This
 * service does no aggregation of its own beyond what's cheap to derive from
 * already-fetched data (category tally, growth %, success rate) — everything
 * expensive lives in the aggregator so Recruiter/Community analytics can
 * share it too.
 */
export class DesignerAnalyticsService {
  constructor(
    private readonly metricsAggregator: MetricsAggregatorService = metricsAggregatorService,
    private readonly trendHistoryRepo: ITrendHistoryRepository = trendHistoryRepository,
    private readonly portfolioProjectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly jobApplicationRepo: IJobApplicationRepository = jobApplicationRepository,
  ) {}

  async getAnalytics(designerId: string): Promise<DesignerAnalyticsDto> {
    const [metrics, weeklySnapshots, monthlySnapshots, trendHistory, projects, applicationsByStatus] =
      await Promise.all([
        this.metricsAggregator.getPortfolioMetrics(designerId),
        this.metricsAggregator.getTrailingSnapshots('designer', designerId, 'week', WEEKLY_WINDOW),
        this.metricsAggregator.getTrailingSnapshots('designer', designerId, 'month', MONTHLY_WINDOW),
        this.trendHistoryRepo.listByOwner(designerId, TREND_HISTORY_LIMIT),
        this.portfolioProjectRepo.findAllByOwner(designerId),
        this.jobApplicationRepo.countByStatusForDesigner(designerId),
      ]);

    const weeklyActivity = weeklySnapshots.map(toActivityPoint);
    const monthlyActivity = monthlySnapshots.map(toActivityPoint);

    const totalApplications = Object.values(applicationsByStatus).reduce((sum, count) => sum + count, 0);
    const talentMatchSuccessRate =
      totalApplications > 0 ? round2((applicationsByStatus.accepted / totalApplications) * 100) : 0;

    return {
      kpis: {
        profileViews: metrics.totalProfileViews,
        portfolioViews: metrics.totalPortfolioViews,
        likes: metrics.totalLikes,
        comments: metrics.totalComments,
        shares: metrics.totalShares,
        bookmarks: metrics.totalBookmarks,
        followersCount: metrics.followersCount,
        engagementRate: metrics.engagementRate,
        jobApplications: metrics.jobApplicationsCount,
        collaborationRequests: metrics.collaborationRequestsCount,
        acceptedCollaborations: metrics.acceptedCollaborationsCount,
        recruiterProfileVisits: metrics.recruiterProfileVisits,
      },
      growth: this.computeGrowth(weeklyActivity),
      weeklyActivity,
      monthlyActivity,
      aiInsights: {
        trendPulseScoreHistory: trendHistory
          .slice()
          .reverse()
          .map((row) => ({ computedAt: row.computedAt, score: row.overallScore, confidence: row.confidence })),
        styleSenseCategoryDistribution: this.computeCategoryDistribution(projects),
        talentMatchSuccessRate,
      },
    };
  }

  private computeCategoryDistribution(
    projects: Array<{ category: string }>,
  ): Array<{ term: string; count: number }> {
    const counts = new Map<string, number>();
    for (const project of projects) {
      counts.set(project.category, (counts.get(project.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([term, count]) => ({ term, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, TOP_N);
  }

  private computeGrowth(weeklyActivity: ActivityPoint[]): DesignerGrowth {
    const latest = weeklyActivity.at(-1);
    const previous = weeklyActivity.at(-2);
    return {
      profileViewsGrowthPct: this.pctChangeFor(latest, previous, 'totalProfileViews'),
      portfolioViewsGrowthPct: this.pctChangeFor(latest, previous, 'totalPortfolioViews'),
      followersGrowthPct: this.pctChangeFor(latest, previous, 'followersCount'),
    };
  }

  private pctChangeFor(
    latest: ActivityPoint | undefined,
    previous: ActivityPoint | undefined,
    field: string,
  ): number | null {
    if (!latest || !previous) {
      return null;
    }
    return percentChange(latest.metrics[field] ?? 0, previous.metrics[field] ?? 0);
  }
}

export const designerAnalyticsService = new DesignerAnalyticsService();
