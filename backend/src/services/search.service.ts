import type { IProfileRepository, DesignerSearchFilters } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IPortfolioProjectRepository, PortfolioSearchFilters } from '@interfaces/portfolio-project-repository.interface';
import type { ProfileAvailability } from '@models/profile.model';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { toPublicProfileDto, type PublicProfileDto } from '@services/profile.service';
import { toProjectDto, type ProjectDto } from '@services/portfolio-project.service';
import { jobService, type JobService, type ListPublicJobsQuery, type JobDto } from '@services/job.service';
import {
  collaborationService,
  type CollaborationService,
  type ListPublicCollaborationsQuery,
} from '@services/collaboration.service';
import type { CollaborationDto } from '@services/collaboration/dto';
import { postService, type PostService, type PostDto } from '@services/post.service';
import { searchHistoryService, type SearchHistoryService } from '@services/search/search-history.service';
import { searchAnalyticsService, type SearchAnalyticsService } from '@services/search/search-analytics.service';
import { interpretQuery, type MatchedTerm } from '@services/search/query-interpreter';
import type { SearchCategory } from '@models/search-history.model';
import { normalizeCursorPagination, buildCursorPage } from '@utils/cursor-pagination';
import { normalizePagination } from '@utils/pagination';
import type { CursorPaginatedResult, PaginatedResult, PaginationQuery } from '@sawaar/shared';

export interface DesignerSearchQuery {
  q?: string;
  skills?: string[];
  softwareSkills?: string[];
  city?: string;
  country?: string;
  educationQuery?: string;
  availability?: ProfileAvailability;
  minExperienceYears?: number;
  cursor?: string;
  limit?: number;
}

export interface PortfolioSearchQuery {
  q?: string;
  category?: string;
  garmentType?: string;
  style?: string;
  fabric?: string;
  color?: string;
  season?: string;
  occasion?: string;
  pattern?: string;
  styleSenseTag?: string;
  minTrendScore?: number;
  cursor?: string;
  limit?: number;
}

const GLOBAL_PREVIEW_LIMIT = 5;

export interface GlobalSearchResult {
  designers: PublicProfileDto[];
  portfolios: ProjectDto[];
  jobs: JobDto[];
  posts: PostDto[];
  collaborations: CollaborationDto[];
  matchedTerms: MatchedTerm[];
  suggestedCategory: SearchCategory | null;
}

/**
 * The Smart Search dispatcher. Designers and Portfolios are genuinely new
 * search capabilities built for this module (see the repository layer);
 * Jobs, Collaborations, and Posts already had a working search/filter
 * implementation from earlier sprints (job.service.ts, collaboration.service.ts,
 * post.service.ts) — this delegates to those directly rather than
 * reimplementing them, and only adds the cross-cutting concerns every search
 * needs regardless of entity: history + analytics recording.
 */
export class SearchService {
  constructor(
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly portfolioRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly jobSvc: JobService = jobService,
    private readonly collaborationSvc: CollaborationService = collaborationService,
    private readonly postSvc: PostService = postService,
    private readonly historyService: SearchHistoryService = searchHistoryService,
    private readonly analyticsService: SearchAnalyticsService = searchAnalyticsService,
  ) {}

  async searchDesigners(userId: string | undefined, query: DesignerSearchQuery): Promise<CursorPaginatedResult<PublicProfileDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const filters: DesignerSearchFilters = {
      q: query.q,
      skills: query.skills,
      softwareSkills: query.softwareSkills,
      city: query.city,
      country: query.country,
      educationQuery: query.educationQuery,
      availability: query.availability,
      minExperienceYears: query.minExperienceYears,
    };
    const rows = await this.profileRepo.searchDesignersAdvanced(filters, cursor, limit + 1);
    const page = buildCursorPage(rows, limit, (row) => row.createdAt.getTime(), (row) => row.id as string);

    const userIds = page.items.map((profile) => profile.userId.toString());
    const users = await this.userRepo.findByIds(userIds);
    const usersById = new Map(users.map((user) => [user.id as string, user]));
    const items: PublicProfileDto[] = [];
    for (const profile of page.items) {
      const user = usersById.get(profile.userId.toString());
      if (user && !user.isSuspended) {
        items.push(toPublicProfileDto(user, profile));
      }
    }

    this.recordIfTextual(userId, query.q, 'designers', items.length);
    return { items, nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  async searchPortfolios(userId: string | undefined, query: PortfolioSearchQuery): Promise<CursorPaginatedResult<ProjectDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const filters: PortfolioSearchFilters = {
      q: query.q,
      category: query.category,
      garmentType: query.garmentType,
      style: query.style,
      fabric: query.fabric,
      color: query.color,
      season: query.season,
      occasion: query.occasion,
      pattern: query.pattern,
      styleSenseTag: query.styleSenseTag,
      minTrendScore: query.minTrendScore,
    };
    const rows = await this.portfolioRepo.searchAdvanced(filters, cursor, limit + 1);
    const page = buildCursorPage(rows, limit, (row) => row.createdAt.getTime(), (row) => row.id as string);
    const items = page.items.map(toProjectDto);

    this.recordIfTextual(userId, query.q, 'portfolios', items.length);
    return { items, nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  async searchJobs(
    userId: string | undefined,
    query: ListPublicJobsQuery,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<JobDto>> {
    const result = await this.jobSvc.listPublicJobs(query, pagination);
    this.recordIfTextual(userId, query.q, 'jobs', result.totalItems);
    return result;
  }

  async searchCollaborations(
    userId: string | undefined,
    query: ListPublicCollaborationsQuery,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<CollaborationDto>> {
    const result = await this.collaborationSvc.listPublicCollaborations(query, pagination);
    this.recordIfTextual(userId, query.q, 'collaborations', result.totalItems);
    return result;
  }

  async searchPosts(
    userId: string | undefined,
    q: string,
    query: { cursor?: string; limit?: number },
    viewerId?: string,
  ): Promise<CursorPaginatedResult<PostDto>> {
    const result = await this.postSvc.searchPosts(q, query, viewerId);
    this.recordIfTextual(userId, q, 'posts', result.items.length);
    return result;
  }

  /**
   * The unified search-bar experience: interprets the free-text query into
   * StyleSense-aligned filters (see query-interpreter.ts) and previews the
   * top few results across every entity in parallel.
   */
  async globalSearch(userId: string | undefined, q: string, viewerId?: string): Promise<GlobalSearchResult> {
    const interpreted = interpretQuery(q);
    const textQuery = interpreted.remainingQuery || undefined;
    const preview = normalizePagination({ limit: GLOBAL_PREVIEW_LIMIT });

    const [designers, portfolios, jobs, posts, collaborations] = await Promise.all([
      this.searchDesigners(undefined, { q: textQuery, city: interpreted.filters.city, limit: GLOBAL_PREVIEW_LIMIT }),
      this.searchPortfolios(undefined, {
        q: textQuery,
        garmentType: interpreted.filters.garmentType,
        style: interpreted.filters.style,
        fabric: interpreted.filters.fabric,
        color: interpreted.filters.color,
        season: interpreted.filters.season,
        occasion: interpreted.filters.occasion,
        pattern: interpreted.filters.pattern,
        limit: GLOBAL_PREVIEW_LIMIT,
      }),
      this.jobSvc.listPublicJobs({ q: textQuery, city: interpreted.filters.city }, preview),
      this.postSvc.searchPosts(q, { limit: GLOBAL_PREVIEW_LIMIT }, viewerId),
      this.collaborationSvc.listPublicCollaborations({ q: textQuery }, preview),
    ]);

    if (userId) {
      const totalResults =
        designers.items.length + portfolios.items.length + jobs.items.length + posts.items.length + collaborations.items.length;
      this.historyService.recordSearch(userId, q, 'all', totalResults);
    }
    this.analyticsService.recordQuery(q, 'all');

    return {
      designers: designers.items,
      portfolios: portfolios.items,
      jobs: jobs.items,
      posts: posts.items,
      collaborations: collaborations.items,
      matchedTerms: interpreted.matchedTerms,
      suggestedCategory: interpreted.suggestedCategory,
    };
  }

  private recordIfTextual(userId: string | undefined, q: string | undefined, category: SearchCategory, resultCount: number): void {
    if (!q?.trim()) {
      return;
    }
    if (userId) {
      this.historyService.recordSearch(userId, q, category, resultCount);
    }
    this.analyticsService.recordQuery(q, category);
  }
}

export const searchService = new SearchService();
