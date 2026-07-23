import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { PostService, extractHashtags } from '@services/post.service';
import type { IPostRepository } from '@interfaces/post-repository.interface';
import type { IHashtagRepository } from '@interfaces/hashtag-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IFollowRepository } from '@interfaces/follow-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import type { ILikeRepository } from '@interfaces/like-repository.interface';
import type { IBookmarkRepository } from '@interfaces/bookmark-repository.interface';
import type { PostDocument } from '@models/post.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';

function createMockPostRepo(overrides: Partial<IPostRepository> = {}): IPostRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    listByAuthor: vi.fn().mockResolvedValue([]),
    listLatest: vi.fn().mockResolvedValue([]),
    listByAuthors: vi.fn().mockResolvedValue([]),
    listTrending: vi.fn().mockResolvedValue([]),
    listByHashtagOverlap: vi.fn().mockResolvedValue([]),
    listEditorsPicks: vi.fn().mockResolvedValue([]),
    search: vi.fn().mockResolvedValue([]),
    incrementCount: vi.fn(),
    setTrendingScore: vi.fn(),
    setEditorsPick: vi.fn(),
    getTopAuthors: vi.fn().mockResolvedValue([]),
    sumEngagementByAuthor: vi.fn().mockResolvedValue({ views: 0, likes: 0, comments: 0, bookmarks: 0, shares: 0 }),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockHashtagRepo(overrides: Partial<IHashtagRepository> = {}): IHashtagRepository {
  return {
    applyDelta: vi.fn(),
    findTrending: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockProjectRepo(
  overrides: Partial<IPortfolioProjectRepository> = {},
): IPortfolioProjectRepository {
  return {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue(null),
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

function createMockFollowRepo(overrides: Partial<IFollowRepository> = {}): IFollowRepository {
  return {
    create: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue(true),
    exists: vi.fn().mockResolvedValue(false),
    listFollowingIds: vi.fn().mockResolvedValue([]),
    listFollowerIds: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockProfileRepo(overrides: Partial<IProfileRepository> = {}): IProfileRepository {
  return {
    create: vi.fn(),
    findByUserId: vi.fn().mockResolvedValue(null),
    updateByUserId: vi.fn(),
    deleteByUserId: vi.fn(),
    setPhoto: vi.fn(),
    setCover: vi.fn(),
    incrementPortfolioProjectsCount: vi.fn(),
    incrementFollowersCount: vi.fn(),
    incrementFollowingCount: vi.fn(),
    search: vi.fn(),
    findCandidatesBySkills: vi.fn(),
    findByUserIds: vi.fn().mockResolvedValue([]),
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
    findByUsername: vi.fn().mockResolvedValue(null),
    findByIds: vi.fn().mockResolvedValue([]),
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

function createMockLikeRepo(overrides: Partial<ILikeRepository> = {}): ILikeRepository {
  return {
    create: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue(true),
    exists: vi.fn().mockResolvedValue(false),
    findLikedTargetIds: vi.fn().mockResolvedValue(new Set()),
    ...overrides,
  };
}

function createMockBookmarkRepo(overrides: Partial<IBookmarkRepository> = {}): IBookmarkRepository {
  return {
    create: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue(true),
    exists: vi.fn().mockResolvedValue(false),
    findBookmarkedTargetIds: vi.fn().mockResolvedValue(new Set()),
    listByUser: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockCloudinary(overrides: Partial<ICloudinaryService> = {}): ICloudinaryService {
  return {
    uploadImage: vi.fn().mockResolvedValue({ url: 'https://img', publicId: 'pub1', bytes: 100, format: 'jpg' }),
    uploadVideo: vi.fn().mockResolvedValue({ url: 'https://vid', publicId: 'pub2', bytes: 100, format: 'mp4' }),
    uploadRaw: vi.fn(),
    deleteAsset: vi.fn(),
    getVideoThumbnailUrl: vi.fn().mockReturnValue('https://thumb'),
    ...overrides,
  };
}

const AUTHOR_ID = new Types.ObjectId().toString();
const OTHER_USER_ID = new Types.ObjectId().toString();
const POST_ID = new Types.ObjectId().toString();
const PROJECT_ID = new Types.ObjectId().toString();

function makePost(overrides: Partial<PostDocument> = {}): PostDocument {
  return {
    id: POST_ID,
    authorId: new Types.ObjectId(AUTHOR_ID),
    postType: 'fashion_showcase',
    text: 'hello world',
    media: [],
    hashtags: [],
    mentionedUserIds: [],
    linkedPortfolioProjectId: null,
    visibility: 'public',
    status: 'published',
    likesCount: 0,
    commentsCount: 0,
    bookmarksCount: 0,
    viewsCount: 0,
    sharesCount: 0,
    isEditorsPick: false,
    trendingScore: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as PostDocument;
}

function makeProject(overrides: Partial<PortfolioProjectDocument> = {}): PortfolioProjectDocument {
  return {
    id: PROJECT_ID,
    ownerId: new Types.ObjectId(AUTHOR_ID),
    title: 'My Project',
    aggregateAiTags: { garmentTypes: [], styles: [], colorPalette: [], fabrics: [], keywords: [] },
    latestTrendScore: null,
    ...overrides,
  } as PortfolioProjectDocument;
}

function buildService(opts: {
  postRepo?: IPostRepository;
  hashtagRepo?: IHashtagRepository;
  projectRepo?: IPortfolioProjectRepository;
  followRepo?: IFollowRepository;
  profileRepo?: IProfileRepository;
  userRepo?: IUserRepository;
  likeRepo?: ILikeRepository;
  bookmarkRepo?: IBookmarkRepository;
  cloudinary?: ICloudinaryService;
} = {}) {
  return new PostService(
    opts.postRepo ?? createMockPostRepo(),
    opts.hashtagRepo ?? createMockHashtagRepo(),
    opts.projectRepo ?? createMockProjectRepo(),
    opts.followRepo ?? createMockFollowRepo(),
    opts.profileRepo ?? createMockProfileRepo(),
    opts.userRepo ?? createMockUserRepo(),
    opts.likeRepo ?? createMockLikeRepo(),
    opts.bookmarkRepo ?? createMockBookmarkRepo(),
    opts.cloudinary ?? createMockCloudinary(),
  );
}

describe('extractHashtags', () => {
  it('parses hashtags out of free text, lowercased and deduped', () => {
    expect(extractHashtags('Loving this #Streetwear look #streetwear #Denim')).toEqual(['streetwear', 'denim']);
  });

  it('merges explicit tags with parsed ones, stripping a leading #', () => {
    expect(extractHashtags('a look', ['#Couture', 'minimal'])).toEqual(['couture', 'minimal']);
  });

  it('returns an empty array when there is no text or explicit tags', () => {
    expect(extractHashtags(undefined)).toEqual([]);
  });
});

describe('PostService.createPost', () => {
  it('rejects a post with neither text nor media', async () => {
    const service = buildService();
    await expect(service.createPost(AUTHOR_ID, { postType: 'fashion_showcase', text: '  ' })).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('creates a published post, parses hashtags, and increments hashtag counts', async () => {
    const hashtagRepo = createMockHashtagRepo();
    const postRepo = createMockPostRepo({ create: vi.fn().mockResolvedValue(makePost({ hashtags: ['couture'] })) });
    const service = buildService({ postRepo, hashtagRepo });

    const dto = await service.createPost(AUTHOR_ID, { postType: 'fashion_showcase', text: 'new #Couture drop' });

    expect(postRepo.create).toHaveBeenCalledWith(expect.objectContaining({ hashtags: ['couture'], status: 'published' }));
    expect(hashtagRepo.applyDelta).toHaveBeenCalledWith(['couture'], 1, expect.any(Date));
    expect(dto.hashtags).toEqual(['couture']);
  });

  it('does not touch hashtag counts for a draft', async () => {
    const hashtagRepo = createMockHashtagRepo();
    const postRepo = createMockPostRepo({
      create: vi.fn().mockResolvedValue(makePost({ hashtags: ['couture'], status: 'draft' })),
    });
    const service = buildService({ postRepo, hashtagRepo });

    await service.createPost(AUTHOR_ID, { postType: 'fashion_showcase', text: '#Couture', status: 'draft' });

    expect(hashtagRepo.applyDelta).not.toHaveBeenCalled();
  });

  it('rejects linking a portfolio project you do not own', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue(makeProject({ ownerId: new Types.ObjectId(OTHER_USER_ID) })),
    });
    const service = buildService({ projectRepo });

    await expect(
      service.createPost(AUTHOR_ID, { postType: 'fashion_showcase', text: 'hi', linkedPortfolioProjectId: PROJECT_ID }),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('uploads media files via cloudinary and includes them on the post', async () => {
    const cloudinary = createMockCloudinary();
    const postRepo = createMockPostRepo({ create: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ postRepo, cloudinary });
    const file = { mimetype: 'image/jpeg', size: 1000, buffer: Buffer.from('x') } as Express.Multer.File;

    await service.createPost(AUTHOR_ID, { postType: 'fashion_showcase' }, [file]);

    expect(cloudinary.uploadImage).toHaveBeenCalled();
    expect(postRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ media: [expect.objectContaining({ url: 'https://img', type: 'image' })] }),
    );
  });
});

describe('PostService.getPost', () => {
  it('increments the view count for a non-author viewer and does not for the author', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ postRepo });

    await service.getPost(POST_ID, OTHER_USER_ID);
    expect(postRepo.incrementCount).toHaveBeenCalledWith(POST_ID, 'viewsCount', 1);

    postRepo.incrementCount = vi.fn();
    await service.getPost(POST_ID, AUTHOR_ID);
    expect(postRepo.incrementCount).not.toHaveBeenCalled();
  });

  it('reports likedByMe/bookmarkedByMe for a viewer who has engaged with the post', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const likeRepo = createMockLikeRepo({ exists: vi.fn().mockResolvedValue(true) });
    const bookmarkRepo = createMockBookmarkRepo({ exists: vi.fn().mockResolvedValue(true) });
    const service = buildService({ postRepo, likeRepo, bookmarkRepo });

    const dto = await service.getPost(POST_ID, OTHER_USER_ID);

    expect(dto).toMatchObject({ likedByMe: true, bookmarkedByMe: true });
  });

  it('reports likedByMe/bookmarkedByMe as false for an anonymous viewer', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const likeRepo = createMockLikeRepo({ exists: vi.fn().mockResolvedValue(true) });
    const service = buildService({ postRepo, likeRepo });

    const dto = await service.getPost(POST_ID, undefined, false);

    expect(dto).toMatchObject({ likedByMe: false, bookmarkedByMe: false });
  });

  it('rejects a draft post viewed by a non-author', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost({ status: 'draft' })) });
    const service = buildService({ postRepo });

    await expect(service.getPost(POST_ID, OTHER_USER_ID)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('allows the author to view their own draft', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost({ status: 'draft' })) });
    const service = buildService({ postRepo });

    await expect(service.getPost(POST_ID, AUTHOR_ID)).resolves.toBeDefined();
  });

  it('rejects a followers-only post for a non-follower', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost({ visibility: 'followers' })) });
    const followRepo = createMockFollowRepo({ exists: vi.fn().mockResolvedValue(false) });
    const service = buildService({ postRepo, followRepo });

    await expect(service.getPost(POST_ID, OTHER_USER_ID)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('allows a follower to view a followers-only post', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost({ visibility: 'followers' })) });
    const followRepo = createMockFollowRepo({ exists: vi.fn().mockResolvedValue(true) });
    const service = buildService({ postRepo, followRepo });

    await expect(service.getPost(POST_ID, OTHER_USER_ID)).resolves.toBeDefined();
  });

  it('enriches the DTO with the linked portfolio project AI summary', async () => {
    const postRepo = createMockPostRepo({
      findById: vi.fn().mockResolvedValue(makePost({ linkedPortfolioProjectId: new Types.ObjectId(PROJECT_ID) })),
    });
    const projectRepo = createMockProjectRepo({ findById: vi.fn().mockResolvedValue(makeProject()) });
    const service = buildService({ postRepo, projectRepo });

    const dto = await service.getPost(POST_ID, AUTHOR_ID);

    expect(dto.linkedProject).toEqual(
      expect.objectContaining({ id: PROJECT_ID, title: 'My Project' }),
    );
  });
});

describe('PostService.updatePost', () => {
  it('rejects a non-author edit', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ postRepo });

    await expect(service.updatePost(OTHER_USER_ID, POST_ID, { text: 'edit' })).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('reconciles hashtag counts between old and new tags for a published post', async () => {
    const postRepo = createMockPostRepo({
      findById: vi.fn().mockResolvedValue(makePost({ hashtags: ['old'] })),
      updateById: vi.fn().mockResolvedValue(makePost({ hashtags: ['new'] })),
    });
    const hashtagRepo = createMockHashtagRepo();
    const service = buildService({ postRepo, hashtagRepo });

    await service.updatePost(AUTHOR_ID, POST_ID, { text: '#new' });

    expect(hashtagRepo.applyDelta).toHaveBeenCalledWith(['new'], 1, expect.any(Date));
    expect(hashtagRepo.applyDelta).toHaveBeenCalledWith(['old'], -1, expect.any(Date));
  });
});

describe('PostService.deletePost', () => {
  it('deletes cloudinary media assets and decrements hashtag counts', async () => {
    const media = [{ url: 'u', publicId: 'p1', type: 'image' as const, width: null, height: null, duration: null, order: 0 }];
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost({ media, hashtags: ['tag'] })) });
    const hashtagRepo = createMockHashtagRepo();
    const cloudinary = createMockCloudinary();
    const service = buildService({ postRepo, hashtagRepo, cloudinary });

    await service.deletePost(AUTHOR_ID, POST_ID);

    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('p1', 'image');
    expect(hashtagRepo.applyDelta).toHaveBeenCalledWith(['tag'], -1, expect.any(Date));
    expect(postRepo.deleteById).toHaveBeenCalledWith(POST_ID);
  });

  it('rejects a non-author delete', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ postRepo });

    await expect(service.deletePost(OTHER_USER_ID, POST_ID)).rejects.toMatchObject({ statusCode: 403 });
  });
});

describe('PostService feeds', () => {
  it('batches a single likedByMe/bookmarkedByMe lookup for a page of posts rather than one per post', async () => {
    const posts = [makePost(), makePost({ id: new Types.ObjectId().toString() })];
    const postRepo = createMockPostRepo({ listLatest: vi.fn().mockResolvedValue(posts) });
    const likeRepo = createMockLikeRepo({ findLikedTargetIds: vi.fn().mockResolvedValue(new Set([posts[0].id])) });
    const bookmarkRepo = createMockBookmarkRepo({ findBookmarkedTargetIds: vi.fn().mockResolvedValue(new Set()) });
    const service = buildService({ postRepo, likeRepo, bookmarkRepo });

    const result = await service.getLatestFeed({}, OTHER_USER_ID);

    expect(likeRepo.findLikedTargetIds).toHaveBeenCalledTimes(1);
    expect(result.items[0].likedByMe).toBe(true);
    expect(result.items[1].likedByMe).toBe(false);
  });

  it('skips the likedByMe/bookmarkedByMe lookup entirely for an anonymous viewer', async () => {
    const postRepo = createMockPostRepo({ listLatest: vi.fn().mockResolvedValue([makePost()]) });
    const likeRepo = createMockLikeRepo();
    const service = buildService({ postRepo, likeRepo });

    const result = await service.getLatestFeed({});

    expect(likeRepo.findLikedTargetIds).not.toHaveBeenCalled();
    expect(result.items[0].likedByMe).toBe(false);
  });

  it('getFollowingFeed resolves the viewer\'s following list before querying posts', async () => {
    const followRepo = createMockFollowRepo({ listFollowingIds: vi.fn().mockResolvedValue([OTHER_USER_ID]) });
    const postRepo = createMockPostRepo({ listByAuthors: vi.fn().mockResolvedValue([makePost()]) });
    const service = buildService({ followRepo, postRepo });

    const result = await service.getFollowingFeed(AUTHOR_ID, {});

    expect(postRepo.listByAuthors).toHaveBeenCalledWith([OTHER_USER_ID], null, expect.any(Number));
    expect(result.items).toHaveLength(1);
  });

  it('getRecommendedFeed builds interest tags from the viewer\'s profile skills and job interests', async () => {
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue({ skills: ['Pattern Making'], jobInterests: ['Streetwear'] }),
    });
    const postRepo = createMockPostRepo({ listByHashtagOverlap: vi.fn().mockResolvedValue([]) });
    const service = buildService({ profileRepo, postRepo });

    await service.getRecommendedFeed(AUTHOR_ID, {});

    expect(postRepo.listByHashtagOverlap).toHaveBeenCalledWith(
      ['pattern making', 'streetwear'],
      null,
      expect.any(Number),
    );
  });

  it('getTrendingFeed paginates via the trendingScore sort field', async () => {
    const first = makePost({ trendingScore: 5 });
    const postRepo = createMockPostRepo({ listTrending: vi.fn().mockResolvedValue([first]) });
    const service = buildService({ postRepo });

    const result = await service.getTrendingFeed({});

    expect(result.items[0].trendingScore).toBe(5);
  });
});
