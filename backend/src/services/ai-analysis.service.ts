import type { AIImageAnalysisDocument, AnalysisStatus } from '@models/ai-image-analysis.model';
import type { IAggregateAiTags } from '@models/portfolio-project.model';
import type { PortfolioMediaDocument } from '@models/portfolio-media.model';
import type { AnalysisResultFields, IVisionService } from '@interfaces/vision-service.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { IPortfolioMediaRepository } from '@interfaces/portfolio-media-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import { aiAnalysisRepository } from '@repositories/ai-image-analysis.repository';
import { portfolioMediaRepository } from '@repositories/portfolio-media.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { geminiVisionService } from '@services/ai/gemini-vision.service';
import { assertOwnership, assertVisible } from '@services/validation.service';
import { formatToImageMimeType } from '@utils/media-validation';
import { withRetry } from '@utils/retry';
import { ApiError } from '@utils/ApiError';
import { logger } from '@utils/logger';
import { env } from '@config/env';
import { emitAppEvent } from '@events/app-events';

export interface AnalysisDto {
  id: string;
  mediaId: string;
  status: AnalysisStatus;
  provider: string;
  garmentType: string | null;
  style: string | null;
  colorPalette: string[];
  primaryColor: string | null;
  secondaryColors: string[];
  fabric: string | null;
  pattern: string | null;
  fit: string | null;
  sleeveType: string | null;
  neckline: string | null;
  occasion: string | null;
  season: string | null;
  genderCategory: string | null;
  fashionCategory: string | null;
  keywords: string[];
  confidenceScore: number | null;
  summary: string | null;
  errorMessage: string | null;
  retryCount: number;
  analyzedAt: Date | null;
}

export function toAnalysisDto(doc: AIImageAnalysisDocument): AnalysisDto {
  return {
    id: doc.id as string,
    mediaId: doc.mediaId.toString(),
    status: doc.status,
    provider: doc.provider,
    garmentType: doc.garmentType,
    style: doc.style,
    colorPalette: doc.colorPalette,
    primaryColor: doc.primaryColor,
    secondaryColors: doc.secondaryColors,
    fabric: doc.fabric,
    pattern: doc.pattern,
    fit: doc.fit,
    sleeveType: doc.sleeveType,
    neckline: doc.neckline,
    occasion: doc.occasion,
    season: doc.season,
    genderCategory: doc.genderCategory,
    fashionCategory: doc.fashionCategory,
    keywords: doc.keywords,
    confidenceScore: doc.confidenceScore,
    summary: doc.summary,
    errorMessage: doc.errorMessage,
    retryCount: doc.retryCount,
    analyzedAt: doc.analyzedAt,
  };
}

/** Source bytes for analysis, when the caller already has them in memory (a fresh upload/replace). */
export interface AnalysisSource {
  buffer: Buffer;
  mimeType: string;
}

const MAX_AGGREGATE_TAGS = 25;

function mergeUnique(existing: string[], additions: string[]): string[] {
  return Array.from(new Set([...existing, ...additions])).slice(-MAX_AGGREGATE_TAGS);
}

/** Drops null/empty values before merging — `mergeUnique` would otherwise happily accumulate literal "null" placeholders for fields StyleSense didn't detect on a given image. */
function presentOnly(values: Array<string | null>): string[] {
  return values.filter((value): value is string => Boolean(value));
}

function mergeAggregateTags(
  existing: IAggregateAiTags,
  result: AnalysisResultFields,
): IAggregateAiTags {
  return {
    garmentTypes: mergeUnique(existing.garmentTypes, presentOnly([result.garmentType])),
    styles: mergeUnique(existing.styles, presentOnly([result.style])),
    colorPalette: mergeUnique(existing.colorPalette, result.colorPalette),
    fabrics: mergeUnique(existing.fabrics, presentOnly([result.fabric])),
    keywords: mergeUnique(existing.keywords, result.keywords),
    seasons: mergeUnique(existing.seasons ?? [], presentOnly([result.season])),
    occasions: mergeUnique(existing.occasions ?? [], presentOnly([result.occasion])),
    patterns: mergeUnique(existing.patterns ?? [], presentOnly([result.pattern])),
    fashionCategories: mergeUnique(existing.fashionCategories ?? [], presentOnly([result.fashionCategory])),
  };
}

/**
 * Orchestrates StyleSense analysis: creates/reuses the AIImageAnalysis
 * record, calls the vision provider with retry, and keeps
 * PortfolioMedia.aiStatus / PortfolioProject.aggregateAiTags in sync.
 *
 * `analyzeMedia` is the one method allowed to swallow errors — per the
 * sprint brief, a failed analysis must never fail the upload/replace it's
 * attached to. Callers that need a hard failure (the manual retry endpoint)
 * still get a definite AnalysisDto back (status 'failed' with a message),
 * not a thrown error, by design: the retry attempt itself succeeded even
 * when the underlying analysis didn't.
 */
export class AIAnalysisService {
  constructor(
    private readonly analysisRepo: IAIAnalysisRepository = aiAnalysisRepository,
    private readonly mediaRepo: IPortfolioMediaRepository = portfolioMediaRepository,
    private readonly projectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly vision: IVisionService = geminiVisionService,
  ) {}

  async analyzeMedia(media: PortfolioMediaDocument, source?: AnalysisSource): Promise<AnalysisDto> {
    const existing = await this.analysisRepo.findByMediaId(media.id as string);
    if (existing && existing.status === 'completed') {
      return toAnalysisDto(existing);
    }

    // A record already existing at this point means this call is a re-attempt
    // (a previous failure, or a manual retry) rather than the media's very
    // first analysis — retryCount should reflect that distinction, not just
    // "how many times has markCompleted/markFailed ever been called".
    const isRetryAttempt = existing !== null;
    const record =
      existing ??
      (await this.analysisRepo.create({
        mediaId: media._id,
        projectId: media.projectId,
        ownerId: media.ownerId,
        provider: 'gemini',
      }));

    try {
      const result = await withRetry(
        () =>
          this.vision.analyzeFashionImage(
            source
              ? { buffer: source.buffer, mimeType: source.mimeType }
              : { url: media.url, mimeType: formatToImageMimeType(media.format) },
          ),
        { retries: env.AI_ANALYSIS_MAX_RETRIES, baseDelayMs: 500 },
      );

      const completed = await this.analysisRepo.markCompleted(
        record.id as string,
        result,
        isRetryAttempt,
      );
      if (!completed) {
        throw new Error('Analysis record disappeared while being completed');
      }

      await this.mediaRepo.updateAiStatus(media.id as string, 'analyzed', completed.id as string);
      await this.rollupProjectTags(media.projectId.toString(), result);
      emitAppEvent('portfolio.ai_analysis_completed', {
        userId: media.ownerId.toString(),
        projectId: media.projectId.toString(),
        mediaId: media.id as string,
      });
      return toAnalysisDto(completed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI analysis failed';
      logger.error('StyleSense analysis failed', { mediaId: media.id, message });

      const failed = await this.analysisRepo.markFailed(
        record.id as string,
        message,
        isRetryAttempt,
      );
      await this.mediaRepo.updateAiStatus(media.id as string, 'failed', null);
      return failed ? toAnalysisDto(failed) : toAnalysisDto(record);
    }
  }

  async retryAnalysis(userId: string, mediaId: string): Promise<AnalysisDto> {
    const media = await this.mediaRepo.findById(mediaId);
    if (!media) {
      throw ApiError.notFound('Media not found');
    }
    assertOwnership(media.ownerId, userId);
    if (media.type !== 'image') {
      throw ApiError.badRequest('Only images can be analyzed by StyleSense');
    }

    return this.analyzeMedia(media);
  }

  async getAnalysis(mediaId: string, requestingUserId?: string): Promise<AnalysisDto | null> {
    const media = await this.mediaRepo.findById(mediaId);
    if (!media) {
      throw ApiError.notFound('Media not found');
    }

    const project = await this.projectRepo.findById(media.projectId.toString());
    if (!project) {
      throw ApiError.notFound('Media not found');
    }
    assertVisible(project.visibility === 'public', project.ownerId, requestingUserId, 'Media not found');

    const analysis = await this.analysisRepo.findByMediaId(mediaId);
    return analysis ? toAnalysisDto(analysis) : null;
  }

  /** Discards any stale analysis tied to a media slot whose underlying asset just changed (replace). */
  async resetAnalysis(mediaId: string): Promise<void> {
    await this.analysisRepo.deleteByMediaId(mediaId);
  }

  private async rollupProjectTags(projectId: string, result: AnalysisResultFields): Promise<void> {
    const project = await this.projectRepo.findById(projectId);
    if (!project) {
      return;
    }
    const merged = mergeAggregateTags(project.aggregateAiTags, result);
    await this.projectRepo.updateAggregateAiTags(projectId, merged);
  }
}

export const aiAnalysisService = new AIAnalysisService();
