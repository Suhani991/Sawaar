import type { PostType } from '@models/post.model';
import type { ICommunityMetrics, IGrowthPoint } from '@models/community-metrics.model';
import type { IRankedTerm } from '@models/recruiter-metrics.model';
import type { AnalyticsSnapshotDocument } from '@models/analytics-snapshot.model';
import type { IPostRepository } from '@interfaces/post-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import { postRepository } from '@repositories/post.repository';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { enrichDesigners, UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';
import {
  metricsAggregatorService,
  type MetricsAggregatorService,
} from '@services/analytics/metrics-aggregator.service';

const WEEKLY_WINDOW = 8;

export interface ActivityPoint {
  periodStart: Date;
  metrics: Record<string, number>;
}

export interface TrendingPostSummary {
  postId: string;
  authorId: string;
  postType: PostType;
  text: string | null;
  trendingScore: number;
  createdAt: Date;
}

export interface ActiveDesignerSummary {
  designer: DesignerSummary;
}

export interface CommunityAnalyticsDto {
  trendingPosts: TrendingPostSummary[];
  mostActiveDesigners: ActiveDesignerSummary[];
  popularCategories: IRankedTerm[];
  popularSkills: IRankedTerm[];
  trendingColors: IRankedTerm[];
  trendingFabrics: IRankedTerm[];
  trendingStyles: IRankedTerm[];
  topAiTags: IRankedTerm[];
  growthByWeek: IGrowthPoint[];
  weeklyActivity: ActivityPoint[];
}

function toActivityPoint(doc: AnalyticsSnapshotDocument): ActivityPoint {
  return { periodStart: doc.periodStart, metrics: doc.metrics };
}

/**
 * Read-side assembly of the platform-wide Community Analytics dashboard.
 * `CommunityMetrics` (via `MetricsAggregatorService`) already holds the raw
 * ranked lists; this service's only job is enriching the bare ids it stores
 * (post ids, designer ids) into display-ready summaries — the same
 * `enrichDesigners` batch lookup TalentMatch/JobApplication use, and a
 * bounded (≤10) set of `findById` calls for trending posts, since
 * `CommunityMetrics.trendingPosts` intentionally stores only `{postId,
 * trendingScore}` rather than a denormalized copy of post content that would
 * go stale between refreshes.
 */
export class CommunityAnalyticsService {
  constructor(
    private readonly metricsAggregator: MetricsAggregatorService = metricsAggregatorService,
    private readonly postRepo: IPostRepository = postRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
  ) {}

  async getAnalytics(): Promise<CommunityAnalyticsDto> {
    const metrics = await this.metricsAggregator.getCommunityMetrics();
    const weeklySnapshots = await this.metricsAggregator.getTrailingSnapshots(
      'platform',
      null,
      'week',
      WEEKLY_WINDOW,
    );

    const [trendingPosts, mostActiveDesigners] = await Promise.all([
      this.enrichTrendingPosts(metrics),
      this.enrichActiveDesigners(metrics),
    ]);

    return {
      trendingPosts,
      mostActiveDesigners,
      popularCategories: metrics.popularCategories,
      popularSkills: metrics.popularSkills,
      trendingColors: metrics.trendingColors,
      trendingFabrics: metrics.trendingFabrics,
      trendingStyles: metrics.trendingStyles,
      topAiTags: metrics.topAiTags,
      growthByWeek: metrics.growthByWeek,
      weeklyActivity: weeklySnapshots.map(toActivityPoint),
    };
  }

  private async enrichTrendingPosts(metrics: ICommunityMetrics): Promise<TrendingPostSummary[]> {
    const docs = await Promise.all(metrics.trendingPosts.map((ref) => this.postRepo.findById(ref.postId)));
    const summaries: TrendingPostSummary[] = [];
    for (const [index, doc] of docs.entries()) {
      if (!doc) {
        continue;
      }
      summaries.push({
        postId: doc.id as string,
        authorId: doc.authorId.toString(),
        postType: doc.postType,
        text: doc.text,
        trendingScore: metrics.trendingPosts[index].trendingScore,
        createdAt: doc.createdAt,
      });
    }
    return summaries;
  }

  private async enrichActiveDesigners(metrics: ICommunityMetrics): Promise<ActiveDesignerSummary[]> {
    const designers = await enrichDesigners(metrics.mostActiveDesignerIds, this.profileRepo, this.userRepo);
    return metrics.mostActiveDesignerIds.map((id) => ({ designer: designers.get(id) ?? UNKNOWN_DESIGNER }));
  }
}

export const communityAnalyticsService = new CommunityAnalyticsService();
