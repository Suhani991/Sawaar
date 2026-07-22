import { Types } from 'mongoose';
import type {
  IAggregateAiTags,
  ILatestTrendScore,
  PortfolioProjectDocument,
  ProjectVisibility,
} from '@models/portfolio-project.model';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IPortfolioMediaRepository } from '@interfaces/portfolio-media-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { portfolioMediaRepository } from '@repositories/portfolio-media.repository';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { aiAnalysisRepository } from '@repositories/ai-image-analysis.repository';
import { cloudinaryService } from '@services/cloudinary.service';
import { resolveThumbnailUrl, toMediaDto, type MediaDto } from '@services/portfolio-media.service';
import { toAnalysisDto } from '@services/ai-analysis.service';
import { ApiError } from '@utils/ApiError';
import { normalizePagination } from '@utils/pagination';
import { assertOwnership, assertVisible } from '@services/validation.service';
import type { PaginatedResult, PaginationQuery } from '@sawaar/shared';

export interface ProjectDto {
  id: string;
  ownerId: string;
  title: string;
  description: string | null;
  category: string;
  subcategory: string | null;
  tags: string[];
  designProcess: string | null;
  materialsUsed: string[];
  projectDate: Date | null;
  visibility: ProjectVisibility;
  thumbnailMediaId: string | null;
  /** Denormalized snapshot of the thumbnail media's URL — see PortfolioProject model. */
  thumbnailUrl: string | null;
  mediaCount: number;
  aggregateAiTags: IAggregateAiTags;
  latestTrendScore: ILatestTrendScore | null;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  viewsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export function toProjectDto(project: PortfolioProjectDocument): ProjectDto {
  return {
    id: project.id as string,
    ownerId: project.ownerId.toString(),
    title: project.title,
    description: project.description,
    category: project.category,
    subcategory: project.subcategory,
    tags: project.tags,
    designProcess: project.designProcess,
    materialsUsed: project.materialsUsed,
    projectDate: project.projectDate,
    visibility: project.visibility,
    thumbnailMediaId: project.thumbnailMediaId?.toString() ?? null,
    thumbnailUrl: project.thumbnailUrl,
    mediaCount: project.mediaCount,
    aggregateAiTags: project.aggregateAiTags,
    latestTrendScore: project.latestTrendScore,
    likesCount: project.likesCount,
    commentsCount: project.commentsCount,
    bookmarksCount: project.bookmarksCount,
    viewsCount: project.viewsCount,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export interface CreateProjectDto {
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

export type UpdateProjectDto = Partial<CreateProjectDto>;

export interface ListPublicProjectsQuery {
  q?: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
  ownerUsername?: string;
}

export interface ProjectWithMediaDto {
  project: ProjectDto;
  media: MediaDto[];
}

export class PortfolioProjectService {
  constructor(
    private readonly projectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly mediaRepo: IPortfolioMediaRepository = portfolioMediaRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly cloudinary: ICloudinaryService = cloudinaryService,
    private readonly analysisRepo: IAIAnalysisRepository = aiAnalysisRepository,
  ) {}

  async createProject(userId: string, dto: CreateProjectDto): Promise<ProjectDto> {
    const project = await this.projectRepo.create({
      ownerId: new Types.ObjectId(userId),
      ...dto,
    });
    await this.profileRepo.incrementPortfolioProjectsCount(userId, 1);
    return toProjectDto(project);
  }

  async getProject(projectId: string, requestingUserId?: string): Promise<ProjectWithMediaDto> {
    const project = await this.requireProject(projectId);
    assertVisible(
      project.visibility === 'public',
      project.ownerId,
      requestingUserId,
      'Portfolio project not found',
    );

    if (requestingUserId && requestingUserId !== project.ownerId.toString()) {
      await this.projectRepo.incrementViewsCount(projectId, 1);
      project.viewsCount += 1;
    }

    const media = await this.mediaRepo.listByProject(projectId);

    // Batch-fetch every image's analysis in one query rather than one per
    // media item, so a project detail view stays a fixed number of round-trips
    // regardless of gallery size.
    const analyses = await this.analysisRepo.findByMediaIds(media.map((item) => item.id as string));
    const analysisByMediaId = new Map(
      analyses.map((doc) => [doc.mediaId.toString(), toAnalysisDto(doc)]),
    );

    return {
      project: toProjectDto(project),
      media: media.map((item) => toMediaDto(item, analysisByMediaId.get(item.id as string) ?? null)),
    };
  }

  async listMyProjects(
    userId: string,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<ProjectDto>> {
    const normalized = normalizePagination(pagination);
    const { items, totalItems } = await this.projectRepo.listByOwner(userId, normalized);

    return {
      items: items.map(toProjectDto),
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  async listPublicProjects(
    query: ListPublicProjectsQuery,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<ProjectDto>> {
    let ownerId: string | undefined;
    if (query.ownerUsername) {
      const owner = await this.userRepo.findByUsername(query.ownerUsername);
      if (!owner) {
        return { items: [], page: 1, limit: 0, totalItems: 0, totalPages: 0 };
      }
      ownerId = owner.id as string;
    }

    const normalized = normalizePagination(pagination);
    const { items, totalItems } = await this.projectRepo.listPublic(
      {
        q: query.q,
        category: query.category,
        subcategory: query.subcategory,
        tags: query.tags,
        ownerId,
      },
      normalized,
    );

    return {
      items: items.map(toProjectDto),
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  async updateProject(
    userId: string,
    projectId: string,
    dto: UpdateProjectDto,
  ): Promise<ProjectDto> {
    const project = await this.requireProject(projectId);
    assertOwnership(project.ownerId, userId);

    const updated = await this.projectRepo.updateById(projectId, dto);
    if (!updated) {
      throw ApiError.notFound('Portfolio project not found');
    }
    return toProjectDto(updated);
  }

  async deleteProject(userId: string, projectId: string): Promise<void> {
    const project = await this.requireProject(projectId);
    assertOwnership(project.ownerId, userId);

    const media = await this.mediaRepo.listByProject(projectId);
    // Independent deletes — parallelize rather than one round-trip at a time.
    await Promise.all(media.map((item) => this.cloudinary.deleteAsset(item.publicId, item.type)));
    await this.mediaRepo.deleteByProjectId(projectId);
    await this.projectRepo.deleteById(projectId);
    await this.profileRepo.incrementPortfolioProjectsCount(userId, -1);
  }

  async setThumbnail(userId: string, projectId: string, mediaId: string): Promise<ProjectDto> {
    const project = await this.requireProject(projectId);
    assertOwnership(project.ownerId, userId);

    const media = await this.mediaRepo.findById(mediaId);
    if (!media || media.projectId.toString() !== projectId) {
      throw ApiError.badRequest('Media does not belong to this project');
    }

    await this.projectRepo.setThumbnail(projectId, mediaId, resolveThumbnailUrl(media));
    const updated = await this.requireProject(projectId);
    return toProjectDto(updated);
  }

  private async requireProject(projectId: string): Promise<PortfolioProjectDocument> {
    const project = await this.projectRepo.findById(projectId);
    if (!project) {
      throw ApiError.notFound('Portfolio project not found');
    }
    return project;
  }
}

export const portfolioProjectService = new PortfolioProjectService();
