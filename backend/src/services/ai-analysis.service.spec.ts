import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { AIAnalysisService } from '@services/ai-analysis.service';
import type { AIImageAnalysisDocument } from '@models/ai-image-analysis.model';
import type { PortfolioMediaDocument } from '@models/portfolio-media.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { IPortfolioMediaRepository } from '@interfaces/portfolio-media-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { AnalysisResultFields, IVisionService } from '@interfaces/vision-service.interface';

function createMockAnalysisRepo(
  overrides: Partial<IAIAnalysisRepository> = {},
): IAIAnalysisRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByMediaId: vi.fn().mockResolvedValue(null),
    findByMediaIds: vi.fn().mockResolvedValue([]),
    markCompleted: vi.fn(),
    markFailed: vi.fn(),
    findCompletedByOwner: vi.fn().mockResolvedValue([]),
    deleteByMediaId: vi.fn(),
    getFieldDistribution: vi.fn().mockResolvedValue([]),
    countByStatus: vi.fn().mockResolvedValue(0),
    listRecentByStatus: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockMediaRepo(
  overrides: Partial<IPortfolioMediaRepository> = {},
): IPortfolioMediaRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    listByProject: vi.fn().mockResolvedValue([]),
    countByProject: vi.fn().mockResolvedValue(0),
    replaceById: vi.fn(),
    setOrder: vi.fn(),
    updateAiStatus: vi.fn(),
    deleteById: vi.fn(),
    deleteByProjectId: vi.fn(),
    ...overrides,
  };
}

function createMockProjectRepo(
  overrides: Partial<IPortfolioProjectRepository> = {},
): IPortfolioProjectRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    incrementMediaCount: vi.fn(),
    incrementEngagementCount: vi.fn(),
    setThumbnail: vi.fn(),
    updateAggregateAiTags: vi.fn(),
    updateLatestTrendScore: vi.fn(),
    listByOwner: vi.fn(),
    listPublic: vi.fn(),
    findAllByOwner: vi.fn().mockResolvedValue([]),
    searchAdvanced: vi.fn().mockResolvedValue([]),
    listTrending: vi.fn().mockResolvedValue([]),
    getCategoryDistribution: vi.fn().mockResolvedValue([]),
    getTopOwners: vi.fn().mockResolvedValue([]),
    sumEngagementByOwner: vi.fn().mockResolvedValue({ views: 0, likes: 0, comments: 0, bookmarks: 0 }),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockVision(overrides: Partial<IVisionService> = {}): IVisionService {
  return {
    analyzeFashionImage: vi.fn(),
    ...overrides,
  };
}

const fakeResult: AnalysisResultFields = {
  garmentType: 'oversized hoodie',
  style: 'streetwear',
  colorPalette: ['black', 'grey'],
  primaryColor: 'black',
  secondaryColors: ['grey'],
  fabric: 'cotton fleece',
  pattern: 'solid',
  fit: 'oversized',
  sleeveType: 'long',
  neckline: 'crew',
  occasion: 'casual',
  season: 'winter',
  genderCategory: 'unisex',
  fashionCategory: 'outerwear',
  keywords: ['streetwear', 'minimal', 'oversized', 'monochrome'],
  confidenceScore: 94,
  summary: 'A monochrome oversized streetwear hoodie.',
};

const ownerId = new Types.ObjectId();
const projectId = new Types.ObjectId();
const mediaId = new Types.ObjectId();

function fakeMedia(overrides: Partial<PortfolioMediaDocument> = {}): PortfolioMediaDocument {
  return {
    id: mediaId.toString(),
    _id: mediaId,
    projectId,
    ownerId,
    type: 'image',
    url: 'https://cdn.example/img.jpg',
    format: 'jpg',
    ...overrides,
  } as unknown as PortfolioMediaDocument;
}

function fakeProject(overrides: Partial<PortfolioProjectDocument> = {}): PortfolioProjectDocument {
  return {
    id: projectId.toString(),
    ownerId,
    visibility: 'public',
    aggregateAiTags: { garmentTypes: [], styles: [], colorPalette: [], fabrics: [], keywords: [] },
    ...overrides,
  } as unknown as PortfolioProjectDocument;
}

function fakeAnalysisDoc(
  overrides: Partial<AIImageAnalysisDocument> = {},
): AIImageAnalysisDocument {
  return {
    id: 'analysis-1',
    mediaId,
    projectId,
    ownerId,
    provider: 'gemini',
    status: 'pending',
    garmentType: null,
    style: null,
    colorPalette: [],
    primaryColor: null,
    secondaryColors: [],
    fabric: null,
    pattern: null,
    fit: null,
    sleeveType: null,
    neckline: null,
    occasion: null,
    season: null,
    genderCategory: null,
    fashionCategory: null,
    keywords: [],
    confidenceScore: null,
    summary: null,
    errorMessage: null,
    retryCount: 0,
    analyzedAt: null,
    ...overrides,
  } as unknown as AIImageAnalysisDocument;
}

describe('AIAnalysisService.analyzeMedia', () => {
  it('creates a record, calls the vision provider, and marks it completed', async () => {
    const analysisRepo = createMockAnalysisRepo({
      create: vi.fn().mockResolvedValue(fakeAnalysisDoc()),
      markCompleted: vi.fn().mockResolvedValue(fakeAnalysisDoc({ status: 'completed', ...fakeResult })),
    });
    const mediaRepo = createMockMediaRepo();
    const projectRepo = createMockProjectRepo({ findById: vi.fn().mockResolvedValue(fakeProject()) });
    const vision = createMockVision({ analyzeFashionImage: vi.fn().mockResolvedValue(fakeResult) });

    const service = new AIAnalysisService(analysisRepo, mediaRepo, projectRepo, vision);
    const dto = await service.analyzeMedia(fakeMedia());

    expect(vision.analyzeFashionImage).toHaveBeenCalledOnce();
    expect(analysisRepo.markCompleted).toHaveBeenCalledWith('analysis-1', fakeResult, false);
    expect(mediaRepo.updateAiStatus).toHaveBeenCalledWith(mediaId.toString(), 'analyzed', 'analysis-1');
    expect(projectRepo.updateAggregateAiTags).toHaveBeenCalledWith(
      projectId.toString(),
      expect.objectContaining({ garmentTypes: ['oversized hoodie'], styles: ['streetwear'] }),
    );
    expect(dto.status).toBe('completed');
  });

  it('skips re-analysis and returns the existing record when already completed', async () => {
    const completed = fakeAnalysisDoc({ status: 'completed', ...fakeResult });
    const analysisRepo = createMockAnalysisRepo({
      findByMediaId: vi.fn().mockResolvedValue(completed),
    });
    const vision = createMockVision();
    const service = new AIAnalysisService(
      analysisRepo,
      createMockMediaRepo(),
      createMockProjectRepo(),
      vision,
    );

    const dto = await service.analyzeMedia(fakeMedia());

    expect(vision.analyzeFashionImage).not.toHaveBeenCalled();
    expect(dto.status).toBe('completed');
  });

  it('marks the record failed and never throws when the vision provider keeps failing', async () => {
    const analysisRepo = createMockAnalysisRepo({
      create: vi.fn().mockResolvedValue(fakeAnalysisDoc()),
      markFailed: vi.fn().mockResolvedValue(fakeAnalysisDoc({ status: 'failed', errorMessage: 'boom' })),
    });
    const mediaRepo = createMockMediaRepo();
    const vision = createMockVision({
      analyzeFashionImage: vi.fn().mockRejectedValue(new Error('boom')),
    });

    const service = new AIAnalysisService(
      analysisRepo,
      mediaRepo,
      createMockProjectRepo(),
      vision,
    );

    const dto = await service.analyzeMedia(fakeMedia());

    expect(dto.status).toBe('failed');
    expect(dto.errorMessage).toBe('boom');
    expect(mediaRepo.updateAiStatus).toHaveBeenCalledWith(mediaId.toString(), 'failed', null);
  });

  it('passes the in-memory buffer to the vision service when a source is provided (no Cloudinary re-fetch)', async () => {
    const analysisRepo = createMockAnalysisRepo({
      create: vi.fn().mockResolvedValue(fakeAnalysisDoc()),
      markCompleted: vi.fn().mockResolvedValue(fakeAnalysisDoc({ status: 'completed', ...fakeResult })),
    });
    const vision = createMockVision({ analyzeFashionImage: vi.fn().mockResolvedValue(fakeResult) });
    const service = new AIAnalysisService(
      analysisRepo,
      createMockMediaRepo(),
      createMockProjectRepo({ findById: vi.fn().mockResolvedValue(fakeProject()) }),
      vision,
    );

    const buffer = Buffer.from('fake-bytes');
    await service.analyzeMedia(fakeMedia(), { buffer, mimeType: 'image/jpeg' });

    expect(vision.analyzeFashionImage).toHaveBeenCalledWith({ buffer, mimeType: 'image/jpeg' });
  });

  it('falls back to fetching the Cloudinary URL when no in-memory source is available (manual retry path)', async () => {
    const analysisRepo = createMockAnalysisRepo({
      create: vi.fn().mockResolvedValue(fakeAnalysisDoc()),
      markCompleted: vi.fn().mockResolvedValue(fakeAnalysisDoc({ status: 'completed', ...fakeResult })),
    });
    const vision = createMockVision({ analyzeFashionImage: vi.fn().mockResolvedValue(fakeResult) });
    const service = new AIAnalysisService(
      analysisRepo,
      createMockMediaRepo(),
      createMockProjectRepo({ findById: vi.fn().mockResolvedValue(fakeProject()) }),
      vision,
    );

    await service.analyzeMedia(fakeMedia());

    expect(vision.analyzeFashionImage).toHaveBeenCalledWith({
      url: 'https://cdn.example/img.jpg',
      mimeType: 'image/jpeg',
    });
  });

  it('does not increment retryCount on a media item\'s very first analysis, only on a genuine re-attempt', async () => {
    const analysisRepo = createMockAnalysisRepo({
      // No existing record — this is the first-ever analysis of this media.
      findByMediaId: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(fakeAnalysisDoc()),
      markCompleted: vi.fn().mockResolvedValue(fakeAnalysisDoc({ status: 'completed', ...fakeResult })),
    });
    const vision = createMockVision({ analyzeFashionImage: vi.fn().mockResolvedValue(fakeResult) });
    const service = new AIAnalysisService(
      analysisRepo,
      createMockMediaRepo(),
      createMockProjectRepo({ findById: vi.fn().mockResolvedValue(fakeProject()) }),
      vision,
    );

    await service.analyzeMedia(fakeMedia());
    expect(analysisRepo.markCompleted).toHaveBeenCalledWith('analysis-1', fakeResult, false);

    // Now simulate a manual retry of a previously-failed record — this time
    // findByMediaId returns an existing (failed) record, so it must count.
    const analysisRepo2 = createMockAnalysisRepo({
      findByMediaId: vi.fn().mockResolvedValue(fakeAnalysisDoc({ status: 'failed' })),
      markCompleted: vi.fn().mockResolvedValue(fakeAnalysisDoc({ status: 'completed', ...fakeResult })),
    });
    const service2 = new AIAnalysisService(
      analysisRepo2,
      createMockMediaRepo(),
      createMockProjectRepo({ findById: vi.fn().mockResolvedValue(fakeProject()) }),
      vision,
    );

    await service2.analyzeMedia(fakeMedia());
    expect(analysisRepo2.markCompleted).toHaveBeenCalledWith('analysis-1', fakeResult, true);
  });
});

describe('AIAnalysisService.retryAnalysis', () => {
  it('rejects a non-owner with 403', async () => {
    const mediaRepo = createMockMediaRepo({ findById: vi.fn().mockResolvedValue(fakeMedia()) });
    const service = new AIAnalysisService(
      createMockAnalysisRepo(),
      mediaRepo,
      createMockProjectRepo(),
      createMockVision(),
    );

    const intruder = new Types.ObjectId().toString();
    await expect(service.retryAnalysis(intruder, mediaId.toString())).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('rejects a video (StyleSense only analyzes images)', async () => {
    const mediaRepo = createMockMediaRepo({
      findById: vi.fn().mockResolvedValue(fakeMedia({ type: 'video' })),
    });
    const service = new AIAnalysisService(
      createMockAnalysisRepo(),
      mediaRepo,
      createMockProjectRepo(),
      createMockVision(),
    );

    await expect(service.retryAnalysis(ownerId.toString(), mediaId.toString())).rejects.toMatchObject(
      { statusCode: 400 },
    );
  });

  it('404s when the media does not exist', async () => {
    const mediaRepo = createMockMediaRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = new AIAnalysisService(
      createMockAnalysisRepo(),
      mediaRepo,
      createMockProjectRepo(),
      createMockVision(),
    );

    await expect(
      service.retryAnalysis(ownerId.toString(), mediaId.toString()),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('AIAnalysisService.getAnalysis (visibility)', () => {
  it('hides analysis for a private project from a non-owner behind a 404', async () => {
    const mediaRepo = createMockMediaRepo({ findById: vi.fn().mockResolvedValue(fakeMedia()) });
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject({ visibility: 'private' })),
    });
    const service = new AIAnalysisService(
      createMockAnalysisRepo(),
      mediaRepo,
      projectRepo,
      createMockVision(),
    );

    const intruder = new Types.ObjectId().toString();
    await expect(service.getAnalysis(mediaId.toString(), intruder)).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('returns null (not an error) when the media is public but not yet analyzed', async () => {
    const mediaRepo = createMockMediaRepo({ findById: vi.fn().mockResolvedValue(fakeMedia()) });
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject({ visibility: 'public' })),
    });
    const analysisRepo = createMockAnalysisRepo({ findByMediaId: vi.fn().mockResolvedValue(null) });
    const service = new AIAnalysisService(analysisRepo, mediaRepo, projectRepo, createMockVision());

    const result = await service.getAnalysis(mediaId.toString(), undefined);
    expect(result).toBeNull();
  });
});
