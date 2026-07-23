import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { PortfolioProjectService } from '@services/portfolio-project.service';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { PortfolioMediaDocument } from '@models/portfolio-media.model';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IPortfolioMediaRepository } from '@interfaces/portfolio-media-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';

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

function createMockProfileRepo(overrides: Partial<IProfileRepository> = {}): IProfileRepository {
  return {
    create: vi.fn(),
    findByUserId: vi.fn(),
    updateByUserId: vi.fn(),
    deleteByUserId: vi.fn(),
    setPhoto: vi.fn(),
    setCover: vi.fn(),
    incrementPortfolioProjectsCount: vi.fn(),
    incrementFollowersCount: vi.fn(),
    incrementFollowingCount: vi.fn(),
    search: vi.fn(),
    findCandidatesBySkills: vi.fn(),
    findByUserIds: vi.fn(),
    searchDesignersAdvanced: vi.fn().mockResolvedValue([]),
    getSkillDistribution: vi.fn().mockResolvedValue([]),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByEmailWithSecrets: vi.fn(),
    findByEmail: vi.fn(),
    findByUsername: vi.fn(),
    findByIds: vi.fn(),
    setRefreshTokenHash: vi.fn(),
    findByRefreshTokenHash: vi.fn(),
    setPasswordResetToken: vi.fn(),
    findByPasswordResetTokenHash: vi.fn(),
    clearPasswordResetToken: vi.fn(),
    updatePasswordHash: vi.fn(),
    setEmailVerificationToken: vi.fn(),
    findByEmailVerificationTokenHash: vi.fn(),
    markEmailVerified: vi.fn(),
    updateLastLoginAt: vi.fn(),
    countCreatedBetween: vi.fn().mockResolvedValue(0),
    listAdmin: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    setSuspended: vi.fn().mockResolvedValue(null),
    setRole: vi.fn().mockResolvedValue(null),
    setVerified: vi.fn().mockResolvedValue(null),
    deleteById: vi.fn().mockResolvedValue(undefined),
    count: vi.fn().mockResolvedValue(0),
    countActiveSince: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockCloudinary(overrides: Partial<ICloudinaryService> = {}): ICloudinaryService {
  return {
    uploadImage: vi.fn(),
    uploadVideo: vi.fn(),
    uploadRaw: vi.fn(),
    deleteAsset: vi.fn(),
    getVideoThumbnailUrl: vi.fn(),
    ...overrides,
  };
}

const ownerId = new Types.ObjectId();
const otherUserId = new Types.ObjectId().toString();

function fakeProject(overrides: Partial<PortfolioProjectDocument> = {}): PortfolioProjectDocument {
  return {
    id: 'project-1',
    ownerId,
    title: 'Monsoon Collection',
    visibility: 'public',
    tags: [],
    materialsUsed: [],
    aggregateAiTags: {},
    latestTrendScore: null,
    likesCount: 0,
    commentsCount: 0,
    bookmarksCount: 0,
    mediaCount: 0,
    thumbnailMediaId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as PortfolioProjectDocument;
}

describe('PortfolioProjectService.getProject (visibility)', () => {
  it('returns a public project to anyone, including anonymous requests', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject({ visibility: 'public' })),
    });
    const service = new PortfolioProjectService(
      projectRepo,
      createMockMediaRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      createMockCloudinary(),
      createMockAnalysisRepo(),
    );

    const result = await service.getProject('project-1', undefined);
    expect(result.project.title).toBe('Monsoon Collection');
  });

  it('hides a private project from a non-owner behind a 404 (not 403 — no existence leak)', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject({ visibility: 'private' })),
    });
    const service = new PortfolioProjectService(
      projectRepo,
      createMockMediaRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      createMockCloudinary(),
      createMockAnalysisRepo(),
    );

    await expect(service.getProject('project-1', otherUserId)).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('lets the owner view their own private project', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject({ visibility: 'private' })),
    });
    const service = new PortfolioProjectService(
      projectRepo,
      createMockMediaRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      createMockCloudinary(),
      createMockAnalysisRepo(),
    );

    const result = await service.getProject('project-1', ownerId.toString());
    expect(result.project.visibility).toBe('private');
  });
});

describe('PortfolioProjectService.updateProject (ownership)', () => {
  it('rejects a non-owner with 403', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject()),
    });
    const service = new PortfolioProjectService(
      projectRepo,
      createMockMediaRepo(),
      createMockProfileRepo(),
      createMockUserRepo(),
      createMockCloudinary(),
      createMockAnalysisRepo(),
    );

    await expect(
      service.updateProject(otherUserId, 'project-1', { title: 'Hijacked' }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(projectRepo.updateById).not.toHaveBeenCalled();
  });
});

describe('PortfolioProjectService.deleteProject (cascade)', () => {
  it('deletes every media asset from Cloudinary before deleting the project, and decrements the profile counter', async () => {
    const media = [
      { id: 'media-1', publicId: 'pub-1', type: 'image' },
      { id: 'media-2', publicId: 'pub-2', type: 'video' },
    ] as unknown as PortfolioMediaDocument[];

    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(fakeProject({ ownerId })),
    });
    const mediaRepo = createMockMediaRepo({ listByProject: vi.fn().mockResolvedValue(media) });
    const profileRepo = createMockProfileRepo();
    const cloudinary = createMockCloudinary();

    const service = new PortfolioProjectService(
      projectRepo,
      mediaRepo,
      profileRepo,
      createMockUserRepo(),
      cloudinary,
      createMockAnalysisRepo(),
    );

    await service.deleteProject(ownerId.toString(), 'project-1');

    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('pub-1', 'image');
    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('pub-2', 'video');
    expect(mediaRepo.deleteByProjectId).toHaveBeenCalledWith('project-1');
    expect(projectRepo.deleteById).toHaveBeenCalledWith('project-1');
    expect(profileRepo.incrementPortfolioProjectsCount).toHaveBeenCalledWith(
      ownerId.toString(),
      -1,
    );
  });
});
