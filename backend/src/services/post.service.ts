import { Types } from 'mongoose';
import type { IPostMedia, PostDocument, PostStatus, PostType, PostVisibility } from '@models/post.model';
import type { IAggregateAiTags, ILatestTrendScore } from '@models/portfolio-project.model';
import type { CreatePostInput, IPostRepository, UpdatePostInput } from '@interfaces/post-repository.interface';
import type { IHashtagRepository } from '@interfaces/hashtag-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IFollowRepository } from '@interfaces/follow-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ILikeRepository } from '@interfaces/like-repository.interface';
import type { IBookmarkRepository } from '@interfaces/bookmark-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import { postRepository } from '@repositories/post.repository';
import { hashtagRepository } from '@repositories/hashtag.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { followRepository } from '@repositories/follow.repository';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { likeRepository } from '@repositories/like.repository';
import { bookmarkRepository } from '@repositories/bookmark.repository';
import { cloudinaryService } from '@services/cloudinary.service';
import { resolveMentions } from '@utils/mentions';
import { assertValidMediaFile } from '@utils/media-validation';
import { normalizeCursorPagination, buildCursorPage } from '@utils/cursor-pagination';
import { refreshPostTrendingScore } from '@services/feed/trending';
import { assertOwnership } from '@services/validation.service';
import { ApiError } from '@utils/ApiError';
import { env } from '@config/env';
import type { CursorPaginatedResult } from '@sawaar/shared';
import { emitAppEvent } from '@events/app-events';

const HASHTAG_PATTERN = /#([a-z0-9_]{1,50})/gi;
const MAX_HASHTAGS = 30;
const MAX_FOLLOWING_FOR_FEED = 2000;

export interface LinkedProjectSummary {
  id: string;
  title: string;
  aggregateAiTags: IAggregateAiTags;
  latestTrendScore: ILatestTrendScore | null;
}

export interface PostDto {
  id: string;
  authorId: string;
  postType: PostType;
  text: string | null;
  media: IPostMedia[];
  hashtags: string[];
  mentionedUserIds: string[];
  linkedPortfolioProjectId: string | null;
  linkedProject: LinkedProjectSummary | null;
  visibility: PostVisibility;
  status: PostStatus;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  viewsCount: number;
  sharesCount: number;
  isEditorsPick: boolean;
  trendingScore: number;
  /** Per-viewer — false/false for an anonymous viewer, never derived from live-counting the Like/Bookmark collections at render time. */
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** Merges hashtags parsed out of free text with any explicitly-tagged ones, lowercased/deduped/capped. */
export function extractHashtags(text: string | undefined, explicitTags: string[] = []): string[] {
  const found = new Set<string>();
  if (text) {
    for (const match of text.matchAll(HASHTAG_PATTERN)) {
      found.add(match[1].toLowerCase());
      if (found.size >= MAX_HASHTAGS) {
        break;
      }
    }
  }
  for (const tag of explicitTags) {
    if (found.size >= MAX_HASHTAGS) {
      break;
    }
    found.add(tag.trim().toLowerCase().replace(/^#/, ''));
  }
  return [...found].filter(Boolean);
}

export interface CreatePostDto {
  postType: PostType;
  text?: string;
  hashtags?: string[];
  linkedPortfolioProjectId?: string;
  visibility?: PostVisibility;
  status?: PostStatus;
}

export type UpdatePostDto = Partial<Omit<CreatePostDto, 'status'>>;

export interface PostFeedQuery {
  cursor?: string;
  limit?: number;
}

export class PostService {
  constructor(
    private readonly postRepo: IPostRepository = postRepository,
    private readonly hashtagRepo: IHashtagRepository = hashtagRepository,
    private readonly projectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly followRepo: IFollowRepository = followRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly likeRepo: ILikeRepository = likeRepository,
    private readonly bookmarkRepo: IBookmarkRepository = bookmarkRepository,
    private readonly cloudinary: ICloudinaryService = cloudinaryService,
  ) {}

  async createPost(userId: string, dto: CreatePostDto, files: Express.Multer.File[] = []): Promise<PostDto> {
    if (!dto.text?.trim() && files.length === 0) {
      throw ApiError.badRequest('A post must have text or at least one media item');
    }

    if (dto.linkedPortfolioProjectId) {
      await this.requireOwnedProject(userId, dto.linkedPortfolioProjectId);
    }

    const media = await this.uploadMedia(userId, files);
    const hashtags = extractHashtags(dto.text, dto.hashtags);
    const mentionedUserIds = dto.text ? await resolveMentions(dto.text, this.userRepo) : [];
    const status = dto.status ?? 'published';

    const input: CreatePostInput = {
      authorId: new Types.ObjectId(userId),
      postType: dto.postType,
      text: dto.text ?? undefined,
      media,
      hashtags,
      mentionedUserIds: mentionedUserIds.map((id) => new Types.ObjectId(id)),
      linkedPortfolioProjectId: dto.linkedPortfolioProjectId
        ? new Types.ObjectId(dto.linkedPortfolioProjectId)
        : undefined,
      visibility: dto.visibility,
      status,
    };

    const post = await this.postRepo.create(input);

    if (status === 'published' && hashtags.length > 0) {
      await this.hashtagRepo.applyDelta(hashtags, 1, post.createdAt);
    }

    if (status === 'published') {
      const recipientIds = mentionedUserIds.filter((id) => id !== userId);
      if (recipientIds.length > 0) {
        emitAppEvent('feed.mentioned', { recipientIds, actorId: userId, contextType: 'post', contextId: post.id as string });
      }
    }

    return this.toDto(post);
  }

  async getPost(postId: string, requestingUserId?: string, recordView = true): Promise<PostDto> {
    const post = await this.requirePost(postId);
    await this.assertPostVisible(post, requestingUserId);

    if (recordView && post.status === 'published' && post.authorId.toString() !== requestingUserId) {
      await this.postRepo.incrementCount(postId, 'viewsCount', 1);
      await refreshPostTrendingScore(this.postRepo, postId);
      post.viewsCount += 1;
    }

    const [likedByMe, bookmarkedByMe] = requestingUserId
      ? await Promise.all([
          this.likeRepo.exists(requestingUserId, 'post', postId),
          this.bookmarkRepo.exists(requestingUserId, 'post', postId),
        ])
      : [false, false];

    return this.toDto(post, likedByMe, bookmarkedByMe);
  }

  async updatePost(userId: string, postId: string, dto: UpdatePostDto): Promise<PostDto> {
    const post = await this.requirePost(postId);
    assertOwnership(post.authorId, userId);

    if (dto.linkedPortfolioProjectId) {
      await this.requireOwnedProject(userId, dto.linkedPortfolioProjectId);
    }

    const nextText = dto.text ?? post.text ?? undefined;
    const nextHashtags = dto.text !== undefined || dto.hashtags !== undefined ? extractHashtags(nextText, dto.hashtags) : post.hashtags;
    const nextMentions = dto.text !== undefined ? await resolveMentions(dto.text, this.userRepo) : null;

    const update: UpdatePostInput = {
      ...(dto.postType !== undefined && { postType: dto.postType }),
      ...(dto.text !== undefined && { text: dto.text }),
      ...(dto.hashtags !== undefined || dto.text !== undefined ? { hashtags: nextHashtags } : {}),
      ...(nextMentions !== null && { mentionedUserIds: nextMentions.map((id) => new Types.ObjectId(id)) }),
      ...(dto.linkedPortfolioProjectId !== undefined && {
        linkedPortfolioProjectId: new Types.ObjectId(dto.linkedPortfolioProjectId),
      }),
      ...(dto.visibility !== undefined && { visibility: dto.visibility }),
    };

    const updated = await this.postRepo.updateById(postId, update);
    if (!updated) {
      throw ApiError.notFound('Post not found');
    }

    if (post.status === 'published' && (dto.hashtags !== undefined || dto.text !== undefined)) {
      await this.reconcileHashtagCounts(post.hashtags, nextHashtags, updated.createdAt);
    }

    return this.toDto(updated);
  }

  async publishPost(userId: string, postId: string): Promise<PostDto> {
    const post = await this.requirePost(postId);
    assertOwnership(post.authorId, userId);

    if (post.status === 'published') {
      return this.toDto(post);
    }

    const updated = await this.postRepo.updateById(postId, { status: 'published' });
    if (!updated) {
      throw ApiError.notFound('Post not found');
    }
    if (updated.hashtags.length > 0) {
      await this.hashtagRepo.applyDelta(updated.hashtags, 1, new Date());
    }
    return this.toDto(updated);
  }

  async deletePost(userId: string, postId: string): Promise<void> {
    const post = await this.requirePost(postId);
    assertOwnership(post.authorId, userId);

    await Promise.all(post.media.map((item) => this.cloudinary.deleteAsset(item.publicId, item.type)));

    if (post.status === 'published' && post.hashtags.length > 0) {
      await this.hashtagRepo.applyDelta(post.hashtags, -1, new Date());
    }

    // Deliberate scope gap (mirrors the Job/bookmarksCount decision in
    // InteractionService): existing Like/Bookmark/Comment rows targeting this
    // post become orphaned rather than cascade-deleted. They're invisible in
    // practice (the post they'd render against is gone) and a cleanup sweep
    // is a fine follow-up, not a correctness requirement for this sprint.
    await this.postRepo.deleteById(postId);
  }

  async incrementShareCount(postId: string): Promise<void> {
    const post = await this.requirePost(postId);
    if (post.status !== 'published') {
      throw ApiError.notFound('Post not found');
    }
    await this.postRepo.incrementCount(postId, 'sharesCount', 1);
    await refreshPostTrendingScore(this.postRepo, postId);
  }

  async listMyPosts(userId: string, query: PostFeedQuery): Promise<CursorPaginatedResult<PostDto>> {
    return this.paginate(query, (cursor, limit) => this.postRepo.listByAuthor(userId, cursor, limit), 'createdAt', userId);
  }

  async getLatestFeed(query: PostFeedQuery, viewerId?: string): Promise<CursorPaginatedResult<PostDto>> {
    return this.paginate(query, (cursor, limit) => this.postRepo.listLatest(cursor, limit), 'createdAt', viewerId);
  }

  async getFollowingFeed(userId: string, query: PostFeedQuery): Promise<CursorPaginatedResult<PostDto>> {
    const authorIds = await this.followRepo.listFollowingIds(userId, MAX_FOLLOWING_FOR_FEED);
    return this.paginate(
      query,
      (cursor, limit) => this.postRepo.listByAuthors(authorIds, cursor, limit),
      'createdAt',
      userId,
    );
  }

  async getTrendingFeed(query: PostFeedQuery, viewerId?: string): Promise<CursorPaginatedResult<PostDto>> {
    return this.paginate(query, (cursor, limit) => this.postRepo.listTrending(cursor, limit), 'trendingScore', viewerId);
  }

  /** Deterministic hashtag-overlap heuristic against the viewer's declared skills/interests — no AI call per request. */
  async getRecommendedFeed(userId: string, query: PostFeedQuery): Promise<CursorPaginatedResult<PostDto>> {
    const profile = await this.profileRepo.findByUserId(userId);
    const interestTags = [...(profile?.skills ?? []), ...(profile?.jobInterests ?? [])].map((tag) =>
      tag.toLowerCase(),
    );
    return this.paginate(
      query,
      (cursor, limit) => this.postRepo.listByHashtagOverlap(interestTags, cursor, limit),
      'trendingScore',
      userId,
    );
  }

  async getEditorsPicksFeed(query: PostFeedQuery, viewerId?: string): Promise<CursorPaginatedResult<PostDto>> {
    return this.paginate(query, (cursor, limit) => this.postRepo.listEditorsPicks(cursor, limit), 'createdAt', viewerId);
  }

  async searchPosts(q: string, query: PostFeedQuery, viewerId?: string): Promise<CursorPaginatedResult<PostDto>> {
    return this.paginate(query, (cursor, limit) => this.postRepo.search(q, cursor, limit), 'createdAt', viewerId);
  }

  async getTrendingHashtags(limit = 20): Promise<Array<{ tag: string; postsCount: number }>> {
    const tags = await this.hashtagRepo.findTrending(limit);
    return tags.map((tag) => ({ tag: tag.tag, postsCount: tag.postsCount }));
  }

  // ------------------------------------------------------------- helpers

  private async paginate(
    query: PostFeedQuery,
    fetch: (cursor: ReturnType<typeof normalizeCursorPagination>['cursor'], fetchLimit: number) => Promise<PostDocument[]>,
    sortField: 'createdAt' | 'trendingScore' = 'createdAt',
    viewerId?: string,
  ): Promise<CursorPaginatedResult<PostDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await fetch(cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => (sortField === 'trendingScore' ? row.trendingScore : row.createdAt.getTime()),
      (row) => row.id as string,
    );

    // One batch lookup per page for likes/bookmarks rather than one query per
    // card — the same "findLikedTargetIds avoids an N+1 per feed page" the
    // repository interface was built for.
    const ids = page.items.map((row) => row.id as string);
    const [likedIds, bookmarkedIds] = viewerId
      ? await Promise.all([
          this.likeRepo.findLikedTargetIds(viewerId, 'post', ids),
          this.bookmarkRepo.findBookmarkedTargetIds(viewerId, 'post', ids),
        ])
      : [new Set<string>(), new Set<string>()];

    const items = await Promise.all(
      page.items.map((row) => this.toDto(row, likedIds.has(row.id as string), bookmarkedIds.has(row.id as string))),
    );
    return { items, nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  private async uploadMedia(userId: string, files: Express.Multer.File[]): Promise<IPostMedia[]> {
    if (files.length === 0) {
      return [];
    }
    const types = files.map((file) => assertValidMediaFile(file));
    const folder = `sawaar/${env.NODE_ENV}/posts/${userId}`;

    return Promise.all(
      files.map(async (file, index) => {
        const type = types[index];
        const result =
          type === 'image'
            ? await this.cloudinary.uploadImage(file.buffer, folder)
            : await this.cloudinary.uploadVideo(file.buffer, folder);
        return {
          url: result.url,
          publicId: result.publicId,
          type,
          width: result.width ?? null,
          height: result.height ?? null,
          duration: result.duration ?? null,
          order: index,
        };
      }),
    );
  }

  private async requireOwnedProject(userId: string, projectId: string): Promise<void> {
    const project = await this.projectRepo.findById(projectId);
    if (!project) {
      throw ApiError.notFound('Portfolio project not found');
    }
    assertOwnership(project.ownerId, userId, 'You can only link your own portfolio projects');
  }

  private async reconcileHashtagCounts(oldTags: string[], newTags: string[], at: Date): Promise<void> {
    const oldSet = new Set(oldTags);
    const newSet = new Set(newTags);
    const added = newTags.filter((tag) => !oldSet.has(tag));
    const removed = oldTags.filter((tag) => !newSet.has(tag));
    await Promise.all([
      added.length > 0 ? this.hashtagRepo.applyDelta(added, 1, at) : Promise.resolve(),
      removed.length > 0 ? this.hashtagRepo.applyDelta(removed, -1, at) : Promise.resolve(),
    ]);
  }

  private async requirePost(postId: string): Promise<PostDocument> {
    const post = await this.postRepo.findById(postId);
    if (!post) {
      throw ApiError.notFound('Post not found');
    }
    return post;
  }

  /** 404s (not 403) for a post that's invisible to this viewer — never confirms existence to a stranger. */
  private async assertPostVisible(post: PostDocument, requestingUserId?: string): Promise<void> {
    const isAuthor = requestingUserId !== undefined && post.authorId.toString() === requestingUserId;
    if (post.status !== 'published' && !isAuthor) {
      throw ApiError.notFound('Post not found');
    }
    if (post.visibility === 'public' || isAuthor) {
      return;
    }
    if (requestingUserId && (await this.followRepo.exists(requestingUserId, post.authorId.toString()))) {
      return;
    }
    throw ApiError.notFound('Post not found');
  }

  private async toDto(post: PostDocument, likedByMe = false, bookmarkedByMe = false): Promise<PostDto> {
    let linkedProject: LinkedProjectSummary | null = null;
    if (post.linkedPortfolioProjectId) {
      const project = await this.projectRepo.findById(post.linkedPortfolioProjectId.toString());
      if (project) {
        linkedProject = {
          id: project.id as string,
          title: project.title,
          aggregateAiTags: project.aggregateAiTags,
          latestTrendScore: project.latestTrendScore,
        };
      }
    }

    return {
      id: post.id as string,
      authorId: post.authorId.toString(),
      postType: post.postType,
      text: post.text,
      media: post.media,
      hashtags: post.hashtags,
      mentionedUserIds: post.mentionedUserIds.map((id) => id.toString()),
      linkedPortfolioProjectId: post.linkedPortfolioProjectId?.toString() ?? null,
      linkedProject,
      visibility: post.visibility,
      status: post.status,
      likesCount: post.likesCount,
      commentsCount: post.commentsCount,
      bookmarksCount: post.bookmarksCount,
      viewsCount: post.viewsCount,
      sharesCount: post.sharesCount,
      isEditorsPick: post.isEditorsPick,
      trendingScore: post.trendingScore,
      likedByMe,
      bookmarkedByMe,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  }
}

export const postService = new PostService();
