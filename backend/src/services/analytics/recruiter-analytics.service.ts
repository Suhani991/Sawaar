import type { ApplicationStatus } from '@models/job-application.model';
import type { IRankedTerm } from '@models/recruiter-metrics.model';
import type { AnalyticsSnapshotDocument } from '@models/analytics-snapshot.model';
import type { ISearchAnalyticsRepository } from '@interfaces/search-analytics-repository.interface';
import { searchAnalyticsRepository } from '@repositories/search-analytics.repository';
import {
  metricsAggregatorService,
  type MetricsAggregatorService,
} from '@services/analytics/metrics-aggregator.service';

const WEEKLY_WINDOW = 8;
const MONTHLY_WINDOW = 6;
const TOP_N = 10;

export interface ActivityPoint {
  periodStart: Date;
  metrics: Record<string, number>;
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

export interface RecruiterAnalyticsDto {
  kpis: RecruiterKpis;
  /** Convenience view of the same pipeline-stage counts as `kpis`, shaped for the "Hiring Funnel" chart. */
  hiringFunnel: Record<ApplicationStatus, number>;
  topSkills: IRankedTerm[];
  /** "Most Requested Fashion Categories" — the recruiter's own job postings, grouped by category. */
  topCategories: IRankedTerm[];
  /** "Most Searched Skills" — reuses Sprint 14's SearchAnalytics counters for the `designers` search category, not a separate collection. */
  mostSearchedSkills: Array<{ term: string; count: number }>;
  weeklyActivity: ActivityPoint[];
  monthlyActivity: ActivityPoint[];
  /** Same monthly buckets as `monthlyActivity` — aliased under the spec's "Hiring Timeline" name since a recruiter's month-over-month pipeline counts ARE its hiring timeline; there is no separate event log to derive a richer view from. */
  hiringTimeline: ActivityPoint[];
}

function toActivityPoint(doc: AnalyticsSnapshotDocument): ActivityPoint {
  return { periodStart: doc.periodStart, metrics: doc.metrics };
}

/**
 * Read-side assembly of the Recruiter Analytics dashboard. Mirrors
 * `DesignerAnalyticsService`'s shape: `MetricsAggregatorService` owns all
 * freshness/refresh logic (itself building on Sprint 10's
 * `JobAnalyticsService`/`RecruiterDashboardService`), this service just
 * shapes the cached totals + trailing snapshots into the dashboard DTO.
 */
export class RecruiterAnalyticsService {
  constructor(
    private readonly metricsAggregator: MetricsAggregatorService = metricsAggregatorService,
    private readonly searchAnalyticsRepo: ISearchAnalyticsRepository = searchAnalyticsRepository,
  ) {}

  async getAnalytics(recruiterId: string): Promise<RecruiterAnalyticsDto> {
    const [metrics, weeklySnapshots, monthlySnapshots, mostSearched] = await Promise.all([
      this.metricsAggregator.getRecruiterMetrics(recruiterId),
      this.metricsAggregator.getTrailingSnapshots('recruiter', recruiterId, 'week', WEEKLY_WINDOW),
      this.metricsAggregator.getTrailingSnapshots('recruiter', recruiterId, 'month', MONTHLY_WINDOW),
      this.searchAnalyticsRepo.listPopular('designers', TOP_N),
    ]);

    const monthlyActivity = monthlySnapshots.map(toActivityPoint);

    return {
      kpis: {
        openJobs: metrics.openJobs,
        closedJobs: metrics.closedJobs,
        draftJobs: metrics.draftJobs,
        archivedJobs: metrics.archivedJobs,
        applicationsReceived: metrics.applicationsReceived,
        avgMatchScore: metrics.avgMatchScore,
        shortlisted: metrics.shortlisted,
        interviewed: metrics.interviewed,
        offered: metrics.offered,
        accepted: metrics.accepted,
        rejected: metrics.rejected,
        interviewRate: metrics.interviewRate,
        offerRate: metrics.offerRate,
        acceptanceRate: metrics.acceptanceRate,
      },
      hiringFunnel: metrics.hiringFunnel,
      topSkills: metrics.topSkills,
      topCategories: metrics.topCategories,
      mostSearchedSkills: mostSearched.map((row) => ({ term: row.query, count: row.count })),
      weeklyActivity: weeklySnapshots.map(toActivityPoint),
      monthlyActivity,
      hiringTimeline: monthlyActivity,
    };
  }
}

export const recruiterAnalyticsService = new RecruiterAnalyticsService();
