import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { PortfolioMediaService, type AiAnalysisPort } from '@services/portfolio-media.service';
import type { PortfolioMediaDocument } from '@models/portfolio-media.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { IPortfolioMediaRepository } from '@interfaces/portfolio-media-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';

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

function createMockAnalysisRepo(
  overrides: Partial<IAIAnalysisRepository> = {},
): IAIAnalysisRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByMediaId: vi.fn(),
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

/** analyzeMedia/resetAnalysis are stubbed as no-ops by default — most of
 *  this file's tests care about the upload/delete/reorder mechanics, not
 *  StyleSense itself, which has its own spec. */
function createMockAiAnalysis(): AiAnalysisPort {
  return {
    analyzeMedia: vi.fn().mockResolvedValue(null),
    resetAnalysis: vi.fn().mockResolvedValue(undefined),
  };
}

function createMockCloudinary(overrides: Partial<ICloudinaryService> = {}): ICloudinaryService {
  return {
    uploadImage: vi.fn().mockResolvedValue({
      url: 'https://cdn.example/img.jpg',
      publicId: 'pub-img',
      bytes: 2048,
      format: 'jpg',
      width: 800,
      height: 600,
    }),
    uploadVideo: vi.fn().mockResolvedValue({
      url: 'https://cdn.example/vid.mp4',
      publicId: 'pub-vid',
      bytes: 4096,
      format: 'mp4',
      duration: 12,
    }),
    uploadRaw: vi.fn(),
    deleteAsset: vi.fn(),
    getVideoThumbnailUrl: vi.fn().mockReturnValue('https://cdn.example/vid-thumb.jpg'),
    ...overrides,
  };
}

const ownerId = new Types.ObjectId();
const projectId = new Types.ObjectId();

function fakeProject(overrides: Partial<PortfolioProjectDocument> = {}): PortfolioProjectDocument {
  return {
    id: projectId.toString(),
    _id: projectId,
    ownerId,
    thumbnailMediaId: null,
    ...overrides,
  } as unknown as PortfolioProjectDocument;
}

function fakeFile(mimetype: string, size = 1024): Express.Multer.File {
  return { mimetype, size, buffer: Buffer.from('fake-bytes') } as Express.Multer.File;
}

describe('PortfolioMediaService.uploadMedia', () => {
  it('uploads images with aiStatus "pending" and orders them after existing media', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject()),
    });
    const mediaRepo = createMockMediaRepo({
      countByProject: vi.fn().mockResolvedValue(2), // two items already on the project
      create: vi
        .fn()
        .mockImplementation((input) =>
          Promise.resolve({ id: `media-${input.order}`, type: input.type, ...input }),
        ),
    });
    const cloudinary = createMockCloudinary();
    const service = new PortfolioMediaService(
      mediaRepo,
      projectRepo,
      cloudinary,
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    const result = await service.uploadMedia(ownerId.toString(), projectId.toString(), [
      fakeFile('image/jpeg'),
    ]);

    expect(cloudinary.uploadImage).toHaveBeenCalledOnce();
    expect(mediaRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ order: 2, aiStatus: 'pending', type: 'image' }),
    );
    expect(result[0].url).toBe('https://cdn.example/img.jpg');
  });

  it('uploads videos with aiStatus "not_applicable" and generates a thumbnail URL', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject()),
    });
    const mediaRepo = createMockMediaRepo({
      create: vi.fn().mockImplementation((input) => Promise.resolve({ id: 'media-0', ...input })),
    });
    const cloudinary = createMockCloudinary();
    const service = new PortfolioMediaService(
      mediaRepo,
      projectRepo,
      cloudinary,
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    await service.uploadMedia(ownerId.toString(), projectId.toString(), [fakeFile('video/mp4')]);

    expect(cloudinary.uploadVideo).toHaveBeenCalledOnce();
    expect(mediaRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        aiStatus: 'not_applicable',
        type: 'video',
        thumbnailUrl: 'https://cdn.example/vid-thumb.jpg',
      }),
    );
  });

  it('auto-assigns the thumbnail when the project has none yet', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject({ thumbnailMediaId: null })),
    });
    const mediaRepo = createMockMediaRepo({
      create: vi.fn().mockResolvedValue({
        id: 'media-new',
        type: 'image',
        url: 'https://cdn.example/new.jpg',
        projectId,
      }),
    });
    const service = new PortfolioMediaService(
      mediaRepo,
      projectRepo,
      createMockCloudinary(),
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    await service.uploadMedia(ownerId.toString(), projectId.toString(), [fakeFile('image/png')]);

    expect(projectRepo.setThumbnail).toHaveBeenCalledWith(
      projectId.toString(),
      'media-new',
      'https://cdn.example/new.jpg',
    );
  });

  it('does not overwrite an existing thumbnail', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject({ thumbnailMediaId: new Types.ObjectId() })),
    });
    const mediaRepo = createMockMediaRepo({
      create: vi.fn().mockResolvedValue({ id: 'media-new', type: 'image', projectId }),
    });
    const service = new PortfolioMediaService(
      mediaRepo,
      projectRepo,
      createMockCloudinary(),
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    await service.uploadMedia(ownerId.toString(), projectId.toString(), [fakeFile('image/png')]);

    expect(projectRepo.setThumbnail).not.toHaveBeenCalled();
  });

  it('rejects upload from a non-owner before ever calling Cloudinary', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject()),
    });
    const cloudinary = createMockCloudinary();
    const service = new PortfolioMediaService(
      createMockMediaRepo(),
      projectRepo,
      cloudinary,
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    const intruder = new Types.ObjectId().toString();
    await expect(
      service.uploadMedia(intruder, projectId.toString(), [fakeFile('image/jpeg')]),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(cloudinary.uploadImage).not.toHaveBeenCalled();
  });

  it('rejects an unsupported file type before calling Cloudinary', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject()),
    });
    const cloudinary = createMockCloudinary();
    const service = new PortfolioMediaService(
      createMockMediaRepo(),
      projectRepo,
      cloudinary,
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    await expect(
      service.uploadMedia(ownerId.toString(), projectId.toString(), [fakeFile('application/pdf')]),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(cloudinary.uploadImage).not.toHaveBeenCalled();
    expect(cloudinary.uploadVideo).not.toHaveBeenCalled();
  });

  it('validates every file in the batch before uploading any of them', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject()),
    });
    const cloudinary = createMockCloudinary();
    const service = new PortfolioMediaService(
      createMockMediaRepo(),
      projectRepo,
      cloudinary,
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    // First file is valid, second is not — if validation ran one-at-a-time
    // interleaved with upload, the first would already be on Cloudinary by
    // the time the second is rejected.
    await expect(
      service.uploadMedia(ownerId.toString(), projectId.toString(), [
        fakeFile('image/jpeg'),
        fakeFile('application/pdf'),
      ]),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(cloudinary.uploadImage).not.toHaveBeenCalled();
  });
});

describe('PortfolioMediaService.deleteMedia', () => {
  it('deletes the Cloudinary asset and reassigns the thumbnail if the deleted media was it', async () => {
    const deletedMediaId = 'media-thumb';
    const remaining = [
      { id: 'media-2', type: 'image', url: 'https://cdn.example/remaining.jpg' },
    ] as unknown as PortfolioMediaDocument[];

    const mediaRepo = createMockMediaRepo({
      findById: vi.fn().mockResolvedValue({
        id: deletedMediaId,
        publicId: 'pub-1',
        type: 'image',
        ownerId,
        projectId,
      } as unknown as PortfolioMediaDocument),
      listByProject: vi.fn().mockResolvedValue(remaining),
    });
    const projectRepo = createMockProjectRepo({
      findById: vi
        .fn()
        .mockResolvedValue(
          fakeProject({ thumbnailMediaId: { toString: () => deletedMediaId } as never }),
        ),
    });

    const cloudinary = createMockCloudinary();
    const service = new PortfolioMediaService(
      mediaRepo,
      projectRepo,
      cloudinary,
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    await service.deleteMedia(ownerId.toString(), deletedMediaId);

    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('pub-1', 'image');
    expect(mediaRepo.deleteById).toHaveBeenCalledWith(deletedMediaId);
    expect(projectRepo.setThumbnail).toHaveBeenCalledWith(
      projectId.toString(),
      'media-2',
      'https://cdn.example/remaining.jpg',
    );
  });

  it('rejects deletion by a non-owner', async () => {
    const mediaRepo = createMockMediaRepo({
      findById: vi.fn().mockResolvedValue({
        id: 'media-1',
        publicId: 'pub-1',
        type: 'image',
        ownerId,
        projectId,
      } as unknown as PortfolioMediaDocument),
    });
    const service = new PortfolioMediaService(
      mediaRepo,
      createMockProjectRepo(),
      createMockCloudinary(),
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    const intruder = new Types.ObjectId().toString();
    await expect(service.deleteMedia(intruder, 'media-1')).rejects.toMatchObject({
      statusCode: 403,
    });
  });
});

describe('PortfolioMediaService.reorderMedia', () => {
  it("rejects a mediaIds list that does not exactly match the project's current media", async () => {
    const existing = [{ id: 'media-1' }, { id: 'media-2' }] as unknown as PortfolioMediaDocument[];
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject()),
    });
    const mediaRepo = createMockMediaRepo({ listByProject: vi.fn().mockResolvedValue(existing) });
    const service = new PortfolioMediaService(
      mediaRepo,
      projectRepo,
      createMockCloudinary(),
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    await expect(
      service.reorderMedia(ownerId.toString(), projectId.toString(), ['media-1']),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('applies the new order when the id set matches exactly', async () => {
    const existing = [
      { id: 'media-1', projectId },
      { id: 'media-2', projectId },
    ] as unknown as PortfolioMediaDocument[];
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject()),
    });
    const mediaRepo = createMockMediaRepo({
      listByProject: vi.fn().mockResolvedValue(existing),
    });
    const service = new PortfolioMediaService(
      mediaRepo,
      projectRepo,
      createMockCloudinary(),
      createMockAnalysisRepo(),
      createMockAiAnalysis(),
    );

    await service.reorderMedia(ownerId.toString(), projectId.toString(), ['media-2', 'media-1']);

    expect(mediaRepo.setOrder).toHaveBeenCalledWith('media-2', 0);
    expect(mediaRepo.setOrder).toHaveBeenCalledWith('media-1', 1);
  });
});
