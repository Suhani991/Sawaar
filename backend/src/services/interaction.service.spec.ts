import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { InteractionService } from '@services/interaction.service';
import { ApiError } from '@utils/ApiError';
import type { ILikeRepository } from '@interfaces/like-repository.interface';
import type { IBookmarkRepository } from '@interfaces/bookmark-repository.interface';
import type { ICommentRepository } from '@interfaces/comment-repository.interface';
import type { IPostRepository } from '@interfaces/post-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IFollowRepository } from '@interfaces/follow-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { PostDocument } from '@models/post.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { CommentDocument } from '@models/comment.model';
import type { JobDocument } from '@models/job.model';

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

function createMockCommentRepo(overrides: Partial<ICommentRepository> = {}): ICommentRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateText: vi.fn(),
    deleteById: vi.fn(),
    listTopLevel: vi.fn().mockResolvedValue([]),
    listReplies: vi.fn().mockResolvedValue([]),
    incrementLikesCount: vi.fn(),
    incrementRepliesCount: vi.fn(),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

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

function createMockJobRepo(overrides: Partial<IJobRepository> = {}): IJobRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    listByRecruiter: vi.fn(),
    listAllByRecruiter: vi.fn().mockResolvedValue([]),
    listPublic: vi.fn(),
    incrementCount: vi.fn(),
    setStatus: vi.fn(),
    listAdmin: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    count: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

const AUTHOR_ID = new Types.ObjectId().toString();
const OTHER_USER_ID = new Types.ObjectId().toString();
const POST_ID = new Types.ObjectId().toString();
const PROJECT_ID = new Types.ObjectId().toString();
const JOB_ID = new Types.ObjectId().toString();

function makePost(overrides: Partial<PostDocument> = {}): PostDocument {
  return {
    id: POST_ID,
    authorId: new Types.ObjectId(AUTHOR_ID),
    status: 'published',
    visibility: 'public',
    createdAt: new Date(),
    likesCount: 0,
    commentsCount: 0,
    bookmarksCount: 0,
    viewsCount: 0,
    ...overrides,
  } as PostDocument;
}

function makeProject(overrides: Partial<PortfolioProjectDocument> = {}): PortfolioProjectDocument {
  return {
    id: PROJECT_ID,
    ownerId: new Types.ObjectId(AUTHOR_ID),
    visibility: 'public',
    ...overrides,
  } as PortfolioProjectDocument;
}

function makeJob(overrides: Partial<JobDocument> = {}): JobDocument {
  return {
    id: JOB_ID,
    recruiterId: new Types.ObjectId(AUTHOR_ID),
    status: 'open',
    ...overrides,
  } as JobDocument;
}

function makeComment(overrides: Partial<CommentDocument> = {}): CommentDocument {
  return {
    id: new Types.ObjectId().toString(),
    authorId: new Types.ObjectId(AUTHOR_ID),
    targetType: 'post',
    targetId: new Types.ObjectId(POST_ID),
    text: 'hello',
    parentCommentId: null,
    mentionedUserIds: [],
    likesCount: 0,
    repliesCount: 0,
    isEdited: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as CommentDocument;
}

function buildService(opts: {
  likeRepo?: ILikeRepository;
  bookmarkRepo?: IBookmarkRepository;
  commentRepo?: ICommentRepository;
  postRepo?: IPostRepository;
  projectRepo?: IPortfolioProjectRepository;
  followRepo?: IFollowRepository;
  userRepo?: IUserRepository;
  jobRepo?: IJobRepository;
} = {}) {
  return new InteractionService(
    opts.likeRepo ?? createMockLikeRepo(),
    opts.bookmarkRepo ?? createMockBookmarkRepo(),
    opts.commentRepo ?? createMockCommentRepo(),
    opts.postRepo ?? createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) }),
    opts.projectRepo ?? createMockProjectRepo({ findById: vi.fn().mockResolvedValue(makeProject()) }),
    opts.followRepo ?? createMockFollowRepo(),
    opts.userRepo ?? createMockUserRepo(),
    opts.jobRepo ?? createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob()) }),
  );
}

describe('InteractionService.toggleLike', () => {
  it('creates a like and increments the post counter when not yet liked', async () => {
    const likeRepo = createMockLikeRepo({ exists: vi.fn().mockResolvedValue(false), create: vi.fn().mockResolvedValue(true) });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ likeRepo, postRepo });

    const result = await service.toggleLike(OTHER_USER_ID, 'post', POST_ID);

    expect(result).toEqual({ liked: true });
    expect(postRepo.incrementCount).toHaveBeenCalledWith(POST_ID, 'likesCount', 1);
  });

  it('removes a like and decrements the counter when already liked', async () => {
    const likeRepo = createMockLikeRepo({ exists: vi.fn().mockResolvedValue(true), remove: vi.fn().mockResolvedValue(true) });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ likeRepo, postRepo });

    const result = await service.toggleLike(OTHER_USER_ID, 'post', POST_ID);

    expect(result).toEqual({ liked: false });
    expect(postRepo.incrementCount).toHaveBeenCalledWith(POST_ID, 'likesCount', -1);
  });

  it('increments the portfolio project counter for project targets', async () => {
    const likeRepo = createMockLikeRepo({ exists: vi.fn().mockResolvedValue(false) });
    const projectRepo = createMockProjectRepo({ findById: vi.fn().mockResolvedValue(makeProject()) });
    const service = buildService({ likeRepo, projectRepo });

    await service.toggleLike(AUTHOR_ID, 'portfolioProject', PROJECT_ID);

    expect(projectRepo.incrementEngagementCount).toHaveBeenCalledWith(PROJECT_ID, 'likesCount', 1);
  });

  it('increments the comment counter for comment targets, skipping visibility checks', async () => {
    const commentId = new Types.ObjectId().toString();
    const likeRepo = createMockLikeRepo({ exists: vi.fn().mockResolvedValue(false) });
    const commentRepo = createMockCommentRepo({ findById: vi.fn().mockResolvedValue(makeComment({ id: commentId })) });
    const service = buildService({ likeRepo, commentRepo });

    await service.toggleLike(OTHER_USER_ID, 'comment', commentId);

    expect(commentRepo.incrementLikesCount).toHaveBeenCalledWith(commentId, 1);
  });

  it('throws not found for a missing post', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = buildService({ postRepo });

    await expect(service.toggleLike(OTHER_USER_ID, 'post', POST_ID)).rejects.toThrow(ApiError);
  });

  it('does not double-adjust the counter when the like repo reports no-op (already existed)', async () => {
    const likeRepo = createMockLikeRepo({ exists: vi.fn().mockResolvedValue(false), create: vi.fn().mockResolvedValue(false) });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ likeRepo, postRepo });

    const result = await service.toggleLike(OTHER_USER_ID, 'post', POST_ID);

    expect(result).toEqual({ liked: false });
    expect(postRepo.incrementCount).not.toHaveBeenCalled();
  });
});

describe('InteractionService.toggleBookmark', () => {
  it('bookmarks a post and increments its counter', async () => {
    const bookmarkRepo = createMockBookmarkRepo({ exists: vi.fn().mockResolvedValue(false) });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ bookmarkRepo, postRepo });

    const result = await service.toggleBookmark(OTHER_USER_ID, 'post', POST_ID);

    expect(result).toEqual({ bookmarked: true });
    expect(postRepo.incrementCount).toHaveBeenCalledWith(POST_ID, 'bookmarksCount', 1);
  });

  it('increments the job bookmarksCount counter for job targets', async () => {
    const bookmarkRepo = createMockBookmarkRepo({ exists: vi.fn().mockResolvedValue(false) });
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob()) });
    const service = buildService({ bookmarkRepo, jobRepo });

    const result = await service.toggleBookmark(OTHER_USER_ID, 'job', JOB_ID);

    expect(result).toEqual({ bookmarked: true });
    expect(jobRepo.incrementCount).toHaveBeenCalledWith(JOB_ID, 'bookmarksCount', 1);
  });

  it('decrements the job bookmarksCount counter when un-bookmarking a job', async () => {
    const bookmarkRepo = createMockBookmarkRepo({ exists: vi.fn().mockResolvedValue(true) });
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob()) });
    const service = buildService({ bookmarkRepo, jobRepo });

    const result = await service.toggleBookmark(OTHER_USER_ID, 'job', JOB_ID);

    expect(result).toEqual({ bookmarked: false });
    expect(jobRepo.incrementCount).toHaveBeenCalledWith(JOB_ID, 'bookmarksCount', -1);
  });

  it('rejects bookmarking a job that does not exist', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = buildService({ jobRepo });

    await expect(service.toggleBookmark(OTHER_USER_ID, 'job', JOB_ID)).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});

describe('InteractionService — post visibility enforcement', () => {
  it('allows a follower to like a followers-only post', async () => {
    const followRepo = createMockFollowRepo({ exists: vi.fn().mockResolvedValue(true) });
    const postRepo = createMockPostRepo({
      findById: vi.fn().mockResolvedValue(makePost({ visibility: 'followers' })),
    });
    const service = buildService({ followRepo, postRepo });

    await expect(service.toggleLike(OTHER_USER_ID, 'post', POST_ID)).resolves.toEqual({ liked: true });
  });

  it('rejects a non-follower with 404 (not 403) for a followers-only post', async () => {
    const followRepo = createMockFollowRepo({ exists: vi.fn().mockResolvedValue(false) });
    const postRepo = createMockPostRepo({
      findById: vi.fn().mockResolvedValue(makePost({ visibility: 'followers' })),
    });
    const service = buildService({ followRepo, postRepo });

    await expect(service.toggleLike(OTHER_USER_ID, 'post', POST_ID)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('allows the author to interact with their own followers-only post', async () => {
    const postRepo = createMockPostRepo({
      findById: vi.fn().mockResolvedValue(makePost({ visibility: 'followers' })),
    });
    const service = buildService({ postRepo });

    await expect(service.toggleLike(AUTHOR_ID, 'post', POST_ID)).resolves.toEqual({ liked: true });
  });

  it('rejects interaction with a draft post as not found', async () => {
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost({ status: 'draft' })) });
    const service = buildService({ postRepo });

    await expect(service.toggleLike(OTHER_USER_ID, 'post', POST_ID)).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('InteractionService.createComment', () => {
  it('creates a top-level comment, resolves mentions, and increments the target counter', async () => {
    const mentionedUser = { id: OTHER_USER_ID, username: 'rina' };
    const userRepo = createMockUserRepo({ findByUsername: vi.fn().mockResolvedValue(mentionedUser) });
    const commentRepo = createMockCommentRepo({ create: vi.fn().mockResolvedValue(makeComment()) });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ commentRepo, postRepo, userRepo });

    await service.createComment(AUTHOR_ID, 'post', POST_ID, 'nice work @rina');

    expect(commentRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ mentionedUserIds: [expect.any(Types.ObjectId)], parentCommentId: null }),
    );
    expect(postRepo.incrementCount).toHaveBeenCalledWith(POST_ID, 'commentsCount', 1);
  });

  it('flattens a reply-to-a-reply onto the top-level ancestor', async () => {
    const topLevelId = new Types.ObjectId().toString();
    const replyId = new Types.ObjectId().toString();
    const reply = makeComment({ id: replyId, parentCommentId: new Types.ObjectId(topLevelId) });
    const commentRepo = createMockCommentRepo({
      findById: vi.fn().mockResolvedValue(reply),
      create: vi.fn().mockResolvedValue(makeComment()),
    });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ commentRepo, postRepo });

    await service.createComment(AUTHOR_ID, 'post', POST_ID, 'agreed', replyId);

    expect(commentRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ parentCommentId: new Types.ObjectId(topLevelId) }),
    );
    expect(commentRepo.incrementRepliesCount).toHaveBeenCalledWith(topLevelId, 1);
  });

  it('rejects a parent comment that belongs to a different target', async () => {
    const parentId = new Types.ObjectId().toString();
    const otherPostId = new Types.ObjectId().toString();
    const commentRepo = createMockCommentRepo({
      findById: vi.fn().mockResolvedValue(makeComment({ id: parentId, targetId: new Types.ObjectId(otherPostId) })),
    });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ commentRepo, postRepo });

    await expect(service.createComment(AUTHOR_ID, 'post', POST_ID, 'hi', parentId)).rejects.toMatchObject({
      statusCode: 400,
    });
  });
});

describe('InteractionService.editComment', () => {
  it('updates text for the comment author', async () => {
    const commentId = new Types.ObjectId().toString();
    const comment = makeComment({ id: commentId, authorId: new Types.ObjectId(AUTHOR_ID) });
    const commentRepo = createMockCommentRepo({
      findById: vi.fn().mockResolvedValue(comment),
      updateText: vi.fn().mockResolvedValue({ ...comment, text: 'edited', isEdited: true }),
    });
    const service = buildService({ commentRepo });

    const result = await service.editComment(AUTHOR_ID, commentId, 'edited');

    expect(result.text).toBe('edited');
  });

  it('rejects editing another user\'s comment with forbidden', async () => {
    const commentId = new Types.ObjectId().toString();
    const commentRepo = createMockCommentRepo({
      findById: vi.fn().mockResolvedValue(makeComment({ id: commentId, authorId: new Types.ObjectId(AUTHOR_ID) })),
    });
    const service = buildService({ commentRepo });

    await expect(service.editComment(OTHER_USER_ID, commentId, 'edited')).rejects.toMatchObject({ statusCode: 403 });
  });
});

describe('InteractionService.deleteComment', () => {
  it('cascade-deletes replies when deleting a top-level comment', async () => {
    const commentId = new Types.ObjectId().toString();
    const comment = makeComment({ id: commentId, authorId: new Types.ObjectId(AUTHOR_ID), repliesCount: 2 });
    const replies = [makeComment(), makeComment()];
    const commentRepo = createMockCommentRepo({
      findById: vi.fn().mockResolvedValue(comment),
      listReplies: vi.fn().mockResolvedValue(replies),
    });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ commentRepo, postRepo });

    await service.deleteComment(AUTHOR_ID, commentId);

    expect(commentRepo.deleteById).toHaveBeenCalledTimes(3);
    expect(postRepo.incrementCount).toHaveBeenCalledWith(POST_ID, 'commentsCount', -3);
  });

  it('decrements the parent reply counter when deleting a single reply', async () => {
    const parentId = new Types.ObjectId().toString();
    const replyId = new Types.ObjectId().toString();
    const reply = makeComment({
      id: replyId,
      authorId: new Types.ObjectId(AUTHOR_ID),
      parentCommentId: new Types.ObjectId(parentId),
    });
    const commentRepo = createMockCommentRepo({ findById: vi.fn().mockResolvedValue(reply) });
    const postRepo = createMockPostRepo({ findById: vi.fn().mockResolvedValue(makePost()) });
    const service = buildService({ commentRepo, postRepo });

    await service.deleteComment(AUTHOR_ID, replyId);

    expect(commentRepo.incrementRepliesCount).toHaveBeenCalledWith(parentId, -1);
    expect(postRepo.incrementCount).toHaveBeenCalledWith(POST_ID, 'commentsCount', -1);
  });

  it('rejects deleting another user\'s comment with forbidden', async () => {
    const commentId = new Types.ObjectId().toString();
    const commentRepo = createMockCommentRepo({
      findById: vi.fn().mockResolvedValue(makeComment({ id: commentId, authorId: new Types.ObjectId(AUTHOR_ID) })),
    });
    const service = buildService({ commentRepo });

    await expect(service.deleteComment(OTHER_USER_ID, commentId)).rejects.toMatchObject({ statusCode: 403 });
  });
});
