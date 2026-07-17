import type { Types } from 'mongoose';
import type {
  IAggregateAiTags,
  ILatestTrendScore,
  PortfolioProjectDocument,
  ProjectVisibility,
} from '@models/portfolio-project.model';
import type { NormalizedPagination } from '@utils/pagination';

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
}
