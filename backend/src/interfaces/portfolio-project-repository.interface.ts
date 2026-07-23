import type { Types } from 'mongoose';
import type {
  IAggregateAiTags,
  ILatestTrendScore,
  PortfolioProjectDocument,
  ProjectVisibility,
} from '@models/portfolio-project.model';
import type { ModerationStatus } from '@models/moderation-status';
import type { NormalizedPagination } from '@utils/pagination';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreateProjectInput {
  ownerId: Types.ObjectId;
  title: string;
  description?: string;
  category: string;
  subcategory?: string;
  tags?: string[];
  designProcess?: string;
  materialsUsed?: string[];
  projectDate?: Date;
  visibility?: ProjectVisibility;
}

export type UpdateProjectInput = Partial<Omit<CreateProjectInput, 'ownerId'>>;

export interface PublicProjectFilters {
  q?: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
  ownerId?: string;
}

export interface ProjectListResult {
  items: PortfolioProjectDocument[];
  totalItems: number;
}

/**
 * Sprint 14 (Smart Search) — Portfolio Search's full filter set, matched
 * against the StyleSense rollup on `aggregateAiTags` (see portfolio-project.model.ts).
 * A separate shape from `PublicProjectFilters` (existing `/portfolio-projects`
 * browse endpoint) so that endpoint stays untouched.
 */
export interface PortfolioSearchFilters {
  q?: string;
  category?: string;
  garmentType?: string;
  style?: string;
  fabric?: string;
  color?: string;
  season?: string;
  occasion?: string;
  pattern?: string;
  /** Matches `aggregateAiTags.keywords` — the free-form StyleSense tag list. */
  styleSenseTag?: string;
  minTrendScore?: number;
}

export interface IPortfolioProjectRepository {
  create(input: CreateProjectInput): Promise<PortfolioProjectDocument>;
  findById(id: string): Promise<PortfolioProjectDocument | null>;
  updateById(id: string, input: UpdateProjectInput): Promise<PortfolioProjectDocument | null>;
  deleteById(id: string): Promise<void>;
  incrementMediaCount(id: string, delta: number): Promise<void>;
  /**
   * likesCount/commentsCount/bookmarksCount existed on the model as placeholder
   * counters since Epic 2 (docs/BACKEND_SPEC.md § 1.3) — never incremented until
   * the Community Feed's polymorphic Like/Comment/Bookmark now exist to drive them.
   */
  incrementEngagementCount(
    id: string,
    field: 'likesCount' | 'commentsCount' | 'bookmarksCount',
    delta: number,
  ): Promise<void>;
  setThumbnail(id: string, mediaId: string | null, thumbnailUrl: string | null): Promise<void>;
  /** Sprint 15 (Analytics) — mirrors Post/Job's own viewsCount increment, incremented on each non-owner project read. */
  incrementViewsCount(id: string, delta: number): Promise<void>;
  updateAggregateAiTags(id: string, tags: IAggregateAiTags): Promise<void>;
  /**
   * Writes the embedded per-project trend snapshot (docs/BACKEND_SPEC.md § 1.3).
   * TrendPulse refreshes this on every portfolio analysis so TalentMatch — which
   * reads `latestTrendScore.score` per project — keeps working unchanged.
   */
  updateLatestTrendScore(id: string, snapshot: ILatestTrendScore): Promise<void>;
  listByOwner(ownerId: string, pagination: NormalizedPagination): Promise<ProjectListResult>;
  /** Unbounded (but capped) fetch of every project a designer owns — used by
   *  TalentMatch's scoring engine, which needs the whole portfolio, not a page of it. */
  findAllByOwner(ownerId: string): Promise<PortfolioProjectDocument[]>;
  listPublic(
    filters: PublicProjectFilters,
    pagination: NormalizedPagination,
  ): Promise<ProjectListResult>;
  /** Sprint 14 (Smart Search) — cursor-paginated Portfolio Search over public projects. */
  searchAdvanced(
    filters: PortfolioSearchFilters,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<PortfolioProjectDocument[]>;
  /** Sprint 14 (Smart Search) — "Trending Portfolios" discovery: public projects ranked by recent engagement, computed at query time (small collection, no persisted score needed). */
  listTrending(limit: number): Promise<PortfolioProjectDocument[]>;
  /** Sprint 15 (Analytics) — "Most Popular Categories" (Community Analytics). */
  getCategoryDistribution(limit: number): Promise<Array<{ term: string; count: number }>>;
  /** Sprint 15 (Analytics) — "Most Active Designers": ranked by recent public project uploads. */
  getTopOwners(limit: number, sinceDate?: Date): Promise<Array<{ ownerId: string; count: number }>>;
  /** Sprint 15 (Analytics) — one round trip for a designer's portfolio-wide totals, feeding PortfolioMetrics. */
  sumEngagementByOwner(
    ownerId: string,
  ): Promise<{ views: number; likes: number; comments: number; bookmarks: number }>;
  /** Sprint 16 (Admin Panel) — ModerationService's hide/remove/restore action. */
  setModerationStatus(id: string, status: ModerationStatus): Promise<void>;
  /** Sprint 16 (Admin Panel) — dashboard KPI: total portfolio uploads platform-wide. */
  countAll(): Promise<number>;
}
