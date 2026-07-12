import type {
  MediaAiStatus,
  MediaType,
  PortfolioMediaDocument,
} from '@models/portfolio-media.model';
import type { IPortfolioMediaRepository } from '@interfaces/portfolio-media-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import { portfolioMediaRepository } from '@repositories/portfolio-media.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { aiAnalysisRepository } from '@repositories/ai-image-analysis.repository';
import { cloudinaryService } from '@services/cloudinary.service';
import { aiAnalysisService, toAnalysisDto, type AnalysisDto } from '@services/ai-analysis.service';
import { ApiError } from '@utils/ApiError';
import { assertValidMediaFile } from '@utils/media-validation';
import { assertOwnership } from '@services/validation.service';
import { env } from '@config/env';

export interface MediaDto {
  id: string;
  projectId: string;
  type: MediaType;
  url: string;
  thumbnailUrl: string | null;
  order: number;
  width: number | null;
  height: number | null;
  duration: number | null;
  aiStatus: MediaAiStatus;
  analysis: AnalysisDto | null;
  createdAt: Date;
}

/** publicId is a Cloudinary implementation detail — deliberately never exposed to the client. */
export function toMediaDto(media: PortfolioMediaDocument, analysis: AnalysisDto | null = null): MediaDto {
  return {
    id: media.id as string,
    projectId: media.projectId.toString(),
    type: media.type,
    url: media.url,
    thumbnailUrl: media.thumbnailUrl,
    order: media.order,
    width: media.width,
    height: media.height,
    duration: media.duration,
    aiStatus: media.aiStatus,
    analysis,
    createdAt: media.createdAt,
  };
}

function initialAiStatus(type: MediaType): MediaAiStatus {
  return type === 'image' ? 'pending' : 'not_applicable';
}

/**
 * The URL to show as a project's thumbnail for a given media item — the
 * image itself, or a video's generated poster frame. Shared by
 * PortfolioMediaService (auto-assignment on upload/delete) and
 * PortfolioProjectService (explicit setThumbnail) so both keep
 * PortfolioProject.thumbnailUrl in sync the same way.
 */
export function resolveThumbnailUrl(media: PortfolioMediaDocument): string | null {
  return media.type === 'image' ? media.url : media.thumbnailUrl;
}

/** The slice of AIAnalysisService this file actually calls — kept as a
 *  structural type (rather than importing the concrete class as the default)
 *  so tests can substitute a mock without booting Gemini. Exported so specs
 *  can annotate their mock's return type and get proper vi.fn() inference. */
export type AiAnalysisPort = {
  analyzeMedia: typeof aiAnalysisService.analyzeMedia;
  resetAnalysis: typeof aiAnalysisService.resetAnalysis;
};

export class PortfolioMediaService {
  constructor(
    private readonly mediaRepo: IPortfolioMediaRepository = portfolioMediaRepository,
    private readonly projectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly cloudinary: ICloudinaryService = cloudinaryService,
    private readonly analysisRepo: IAIAnalysisRepository = aiAnalysisRepository,
    private readonly aiAnalysis: AiAnalysisPort = aiAnalysisService,
  ) {}

  async uploadMedia(
    userId: string,
    projectId: string,
    files: Express.Multer.File[],
  ): Promise<MediaDto[]> {
    if (files.length === 0) {
      throw ApiError.badRequest('At least one file is required');
    }

    const project = await this.projectRepo.findById(projectId);
    if (!project) {
      throw ApiError.notFound('Portfolio project not found');
    }
    assertOwnership(project.ownerId, userId);

    // Validate every file before uploading any of them — a bad file later in
    // the batch shouldn't leave earlier ones already uploaded to Cloudinary.
    const types = files.map((file) => assertValidMediaFile(file));

    const startOrder = await this.mediaRepo.countByProject(projectId);
    const folder = `sawaar/${env.NODE_ENV}/portfolio/${projectId}`;

    // Independent uploads — parallelize rather than one round-trip at a time.
    const created: PortfolioMediaDocument[] = await Promise.all(
      files.map(async (file, index) => {
        const type = types[index];
        const result =
          type === 'image'
            ? await this.cloudinary.uploadImage(file.buffer, folder)
            : await this.cloudinary.uploadVideo(file.buffer, folder);

        return this.mediaRepo.create({
          projectId: project._id,
          ownerId: project.ownerId,
          type,
          url: result.url,
          publicId: result.publicId,
          thumbnailUrl:
            type === 'video' ? this.cloudinary.getVideoThumbnailUrl(result.publicId) : undefined,
          order: startOrder + index,
          aiStatus: initialAiStatus(type),
          width: result.width,
          height: result.height,
          duration: result.duration,
          bytes: result.bytes,
          format: result.format,
        });
      }),
    );

    await this.projectRepo.incrementMediaCount(projectId, created.length);

    // First media ever uploaded to a project with no thumbnail yet becomes it automatically.
    if (!project.thumbnailMediaId) {
      const firstImage = created.find((item) => item.type === 'image') ?? created[0];
      await this.projectRepo.setThumbnail(
        projectId,
        firstImage.id as string,
        resolveThumbnailUrl(firstImage),
      );
    }

    // StyleSense: analyze every freshly-uploaded image inline, using the
    // multer buffer already in memory (no re-download from Cloudinary needed
    // for this, the common, path). Each call swallows its own errors — a
    // Gemini outage must never fail the upload itself (aiStatus just stays
    // 'failed' with a record the owner can retry).
    const analyses = await Promise.all(
      created.map((item, index) =>
        item.type === 'image'
          ? this.aiAnalysis.analyzeMedia(item, {
              buffer: files[index].buffer,
              mimeType: files[index].mimetype,
            })
          : Promise.resolve(null),
      ),
    );

    return created.map((item, index) => toMediaDto(item, analyses[index]));
  }

  async deleteMedia(userId: string, mediaId: string): Promise<void> {
    const media = await this.requireMedia(mediaId);
    assertOwnership(media.ownerId, userId);

    await this.cloudinary.deleteAsset(media.publicId, media.type);
    await this.mediaRepo.deleteById(mediaId);
    await this.analysisRepo.deleteByMediaId(mediaId);
    await this.projectRepo.incrementMediaCount(media.projectId.toString(), -1);

    const project = await this.projectRepo.findById(media.projectId.toString());
    if (project?.thumbnailMediaId?.toString() === mediaId) {
      const remaining = await this.mediaRepo.listByProject(media.projectId.toString());
      const next = remaining[0];
      await this.projectRepo.setThumbnail(
        media.projectId.toString(),
        (next?.id as string | undefined) ?? null,
        next ? resolveThumbnailUrl(next) : null,
      );
    }
  }

  async replaceMedia(
    userId: string,
    mediaId: string,
    file: Express.Multer.File,
  ): Promise<MediaDto> {
    const media = await this.requireMedia(mediaId);
    assertOwnership(media.ownerId, userId);

    const type = assertValidMediaFile(file);
    const folder = `sawaar/${env.NODE_ENV}/portfolio/${media.projectId.toString()}`;

    const result =
      type === 'image'
        ? await this.cloudinary.uploadImage(file.buffer, folder)
        : await this.cloudinary.uploadVideo(file.buffer, folder);

    await this.cloudinary.deleteAsset(media.publicId, media.type);

    const updated = await this.mediaRepo.replaceById(mediaId, {
      type,
      url: result.url,
      publicId: result.publicId,
      thumbnailUrl:
        type === 'video' ? this.cloudinary.getVideoThumbnailUrl(result.publicId) : undefined,
      width: result.width,
      height: result.height,
      duration: result.duration,
      bytes: result.bytes,
      format: result.format,
    });

    if (!updated) {
      throw ApiError.notFound('Media not found');
    }

    // If this media is the project's thumbnail, its denormalized URL
    // snapshot is now stale (the underlying asset just changed) — refresh it.
    const project = await this.projectRepo.findById(media.projectId.toString());
    if (project?.thumbnailMediaId?.toString() === mediaId) {
      await this.projectRepo.setThumbnail(
        media.projectId.toString(),
        mediaId,
        resolveThumbnailUrl(updated),
      );
    }

    // The old analysis (if any) describes an asset that no longer exists at
    // this mediaId — discard it before re-analyzing so a completed record
    // for the previous image doesn't get treated as still valid.
    await this.aiAnalysis.resetAnalysis(mediaId);
    const analysis =
      type === 'image'
        ? await this.aiAnalysis.analyzeMedia(updated, { buffer: file.buffer, mimeType: file.mimetype })
        : null;

    return toMediaDto(updated, analysis);
  }

  async reorderMedia(userId: string, projectId: string, mediaIds: string[]): Promise<MediaDto[]> {
    const project = await this.projectRepo.findById(projectId);
    if (!project) {
      throw ApiError.notFound('Portfolio project not found');
    }
    assertOwnership(project.ownerId, userId);

    const existing = await this.mediaRepo.listByProject(projectId);
    const existingIds = new Set(existing.map((item) => item.id as string));

    if (mediaIds.length !== existing.length || !mediaIds.every((id) => existingIds.has(id))) {
      throw ApiError.badRequest(
        'mediaIds must contain exactly the set of media currently on this project',
      );
    }

    await Promise.all(mediaIds.map((id, index) => this.mediaRepo.setOrder(id, index)));

    const reordered = await this.mediaRepo.listByProject(projectId);
    return this.attachAnalyses(reordered);
  }

  /** Batch-fetches analyses for a list of media so a grid/list view never does one query per item. */
  private async attachAnalyses(mediaList: PortfolioMediaDocument[]): Promise<MediaDto[]> {
    const analyses = await this.analysisRepo.findByMediaIds(
      mediaList.map((item) => item.id as string),
    );
    const byMediaId = new Map(analyses.map((doc) => [doc.mediaId.toString(), toAnalysisDto(doc)]));
    return mediaList.map((item) => toMediaDto(item, byMediaId.get(item.id as string) ?? null));
  }

  private async requireMedia(mediaId: string): Promise<PortfolioMediaDocument> {
    const media = await this.mediaRepo.findById(mediaId);
    if (!media) {
      throw ApiError.notFound('Media not found');
    }
    return media;
  }
}

export const portfolioMediaService = new PortfolioMediaService();
