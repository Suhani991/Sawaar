import { Types } from 'mongoose';
import type { CommentDocument, CommentTargetType } from '@models/comment.model';
import type { LikeTargetType } from '@models/like.model';
import type { BookmarkTargetType } from '@models/bookmark.model';
import type { ILikeRepository } from '@interfaces/like-repository.interface';
import type { IBookmarkRepository } from '@interfaces/bookmark-repository.interface';
import type { ICommentRepository } from '@interfaces/comment-repository.interface';
import type { IPostRepository } from '@interfaces/post-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IFollowRepository } from '@interfaces/follow-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import { likeRepository } from '@repositories/like.repository';
import { bookmarkRepository } from '@repositories/bookmark.repository';
import { commentRepository } from '@repositories/comment.repository';
import { postRepository } from '@repositories/post.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { followRepository } from '@repositories/follow.repository';
import { userRepository } from '@repositories/user.repository';
import { jobRepository } from '@repositories/job.repository';
import { resolveMentions } from '@utils/mentions';
import { refreshPostTrendingScore } from '@services/feed/trending';
import { normalizeCursorPagination, buildCursorPage } from '@utils/cursor-pagination';
import { assertOwnership, assertVisible } from '@services/validation.service';
import { ApiError } from '@utils/ApiError';
import type { CursorPaginatedResult } from '@sawaar/shared';
import { emitAppEvent } from '@events/app-events';

const MAX_REPLIES_PER_DELETE_SWEEP = 500;
/** Bookmark counts that trigger a "milestone" notification to the owner. */
const BOOKMARK_MILESTONES = [5, 10, 25, 50, 100, 250, 500, 1000];

export interface CommentDto {
  id: string;
  authorId: string;
  targetType: CommentTargetType;
  targetId: string;
  text: string;
  parentCommentId: string | null;
  mentionedUserIds: string[];
  likesCount: number;
  repliesCount: number;
  isEdited: boolean;
  createdAt: Date;
}

function toCommentDto(doc: CommentDocument): CommentDto {
  return {
    id: doc.id as string,
    authorId: doc.authorId.toString(),
    targetType: doc.targetType,
    targetId: doc.targetId.toString(),
    text: doc.text,
    parentCommentId: doc.parentCommentId?.toString() ?? null,
    mentionedUserIds: doc.mentionedUserIds.map((id) => id.toString()),
    likesCount: doc.likesCount,
    repliesCount: doc.repliesCount,
    isEdited: doc.isEdited,
    createdAt: doc.createdAt,
  };
}

/**
 * The one deliberate exception to "one service per collection" (per
 * docs/BACKEND_SPEC.md § 5): Like, Bookmark, and Comment share this service
 * because their logic — toggle-create-or-delete for Like/Bookmark;
 * create/list/edit/delete for Comment — is identical regardless of whether
 * the target is a Post, a PortfolioProject, or (for likes) a Comment itself.
 */
export class InteractionService {
  constructor(
    private readonly likeRepo: ILikeRepository = likeRepository,
    private readonly bookmarkRepo: IBookmarkRepository = bookmarkRepository,
    private readonly commentRepo: ICommentRepository = commentRepository,
    private readonly postRepo: IPostRepository = postRepository,
    private readonly portfolioProjectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly followRepo: IFollowRepository = followRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly jobRepo: IJobRepository = jobRepository,
  ) {}

  // ---------------------------------------------------------------- Like

  async toggleLike(
    userId: string,
    targetType: LikeTargetType,
    targetId: string,
  ): Promise<{ liked: boolean }> {
    if (targetType === 'comment') {
      const comment = await this.requireComment(targetId);
      return this.toggleLikeGeneric(userId, targetType, targetId, async (delta) => {
        await this.commentRepo.incrementLikesCount(comment.id as string, delta);
      });
    }

    await this.assertTargetVisible(targetType, targetId, userId);
    const result = await this.toggleLikeGeneric(userId, targetType, targetId, (delta) =>
      this.adjustEngagementCount(targetType, targetId, 'likesCount', delta),
    );
    if (result.liked) {
      await this.emitLikeNotification(userId, targetType, targetId);
    }
    return result;
  }

  private async emitLikeNotification(
    actorId: string,
    targetType: 'post' | 'portfolioProject',
    targetId: string,
  ): Promise<void> {
    const recipientId =
      targetType === 'post'
        ? (await this.postRepo.findById(targetId))?.authorId.toString()
        : (await this.portfolioProjectRepo.findById(targetId))?.ownerId.toString();
    if (recipientId) {
      emitAppEvent('feed.like_received', {
        recipientId,
        actorId,
        targetType: targetType === 'post' ? 'post' : 'project',
        targetId,
      });
    }
  }

  private async toggleLikeGeneric(
    userId: string,
    targetType: LikeTargetType,
    targetId: string,
    applyDelta: (delta: number) => Promise<void>,
  ): Promise<{ liked: boolean }> {
    const alreadyLiked = await this.likeRepo.exists(userId, targetType, targetId);
    if (alreadyLiked) {
      const removed = await this.likeRepo.remove(userId, targetType, targetId);
      if (removed) {
        await applyDelta(-1);
      }
      return { liked: false };
    }

    const created = await this.likeRepo.create(userId, targetType, targetId);
    if (created) {
      await applyDelta(1);
    }
    return { liked: created };
  }

  // ------------------------------------------------------------ Bookmark

  async toggleBookmark(
    userId: string,
    targetType: BookmarkTargetType,
    targetId: string,
  ): Promise<{ bookmarked: boolean }> {
    if (targetType === 'job') {
      // Jobs have no visibility concept (public/followers) to check — only existence.
      const job = await this.jobRepo.findById(targetId);
      if (!job) {
        throw ApiError.notFound('Job not found');
      }
    } else {
      await this.assertTargetVisible(targetType, targetId, userId);
    }

    const alreadyBookmarked = await this.bookmarkRepo.exists(userId, targetType, targetId);
    if (alreadyBookmarked) {
      const removed = await this.bookmarkRepo.remove(userId, targetType, targetId);
      if (removed) {
        await this.adjustBookmarkCount(targetType, targetId, -1);
      }
      return { bookmarked: false };
    }

    const created = await this.bookmarkRepo.create(userId, targetType, targetId);
    if (created) {
      await this.adjustBookmarkCount(targetType, targetId, 1);
      await this.emitBookmarkMilestone(targetType, targetId);
    }
    return { bookmarked: created };
  }

  private async emitBookmarkMilestone(targetType: BookmarkTargetType, targetId: string): Promise<void> {
    let count: number | undefined;
    let recipientId: string | undefined;
    if (targetType === 'job') {
      const job = await this.jobRepo.findById(targetId);
      count = job?.bookmarksCount;
      recipientId = job?.recruiterId.toString();
    } else if (targetType === 'post') {
      const post = await this.postRepo.findById(targetId);
      count = post?.bookmarksCount;
      recipientId = post?.authorId.toString();
    } else {
      const project = await this.portfolioProjectRepo.findById(targetId);
      count = project?.bookmarksCount;
      recipientId = project?.ownerId.toString();
    }
    if (recipientId && count !== undefined && BOOKMARK_MILESTONES.includes(count)) {
      emitAppEvent('feed.bookmark_milestone', {
        recipientId,
        targetType: targetType === 'portfolioProject' ? 'project' : targetType,
        targetId,
        count,
      });
    }
  }

  private async adjustBookmarkCount(
    targetType: BookmarkTargetType,
    targetId: string,
    delta: number,
  ): Promise<void> {
    if (targetType === 'job') {
      await this.jobRepo.incrementCount(targetId, 'bookmarksCount', delta);
    } else {
      await this.adjustEngagementCount(targetType, targetId, 'bookmarksCount', delta);
    }
  }

  async listMyBookmarks(
    userId: string,
    targetType: BookmarkTargetType | undefined,
    query: { cursor?: string; limit?: number },
  ): Promise<CursorPaginatedResult<{ targetType: BookmarkTargetType; targetId: string; createdAt: Date }>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.bookmarkRepo.listByUser(userId, targetType, cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );
    return {
      items: page.items.map((row) => ({
        targetType: row.targetType,
        targetId: row.targetId.toString(),
        createdAt: row.createdAt,
      })),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    };
  }

  // ------------------------------------------------------------- Comment

  async createComment(
    authorId: string,
    targetType: CommentTargetType,
    targetId: string,
    text: string,
    parentCommentId?: string,
  ): Promise<CommentDto> {
    await this.assertTargetVisible(targetType, targetId, authorId);

    // One-level threading: a reply always attaches to the top-level ancestor,
    // even if the client replies to a reply — flattening rather than growing
    // deeper nesting, per docs/BACKEND_SPEC.md § 1.6's explicit scope decision.
    let topLevelParentId: string | null = null;
    let replyRecipientId: string | null = null;
    if (parentCommentId) {
      const parent = await this.requireComment(parentCommentId);
      if (parent.targetType !== targetType || parent.targetId.toString() !== targetId) {
        throw ApiError.badRequest('Parent comment does not belong to this target');
      }
      topLevelParentId = parent.parentCommentId?.toString() ?? (parent.id as string);
      replyRecipientId = parent.authorId.toString();
    }

    const mentionedUserIds = await resolveMentions(text, this.userRepo);

    const comment = await this.commentRepo.create({
      authorId: new Types.ObjectId(authorId),
      targetType,
      targetId: new Types.ObjectId(targetId),
      text,
      parentCommentId: topLevelParentId ? new Types.ObjectId(topLevelParentId) : null,
      mentionedUserIds: mentionedUserIds.map((id) => new Types.ObjectId(id)),
    });

    await this.adjustEngagementCount(targetType, targetId, 'commentsCount', 1);
    if (topLevelParentId) {
      await this.commentRepo.incrementRepliesCount(topLevelParentId, 1);
    }

    await this.emitCommentNotifications(authorId, targetType, targetId, comment.id as string, replyRecipientId);
    if (mentionedUserIds.length > 0) {
      const recipientIds = mentionedUserIds.filter((id) => id !== authorId);
      if (recipientIds.length > 0) {
        emitAppEvent('feed.mentioned', {
          recipientIds,
          actorId: authorId,
          contextType: 'comment',
          contextId: comment.id as string,
        });
      }
    }

    return toCommentDto(comment);
  }

  private async emitCommentNotifications(
    authorId: string,
    targetType: CommentTargetType,
    targetId: string,
    commentId: string,
    replyRecipientId: string | null,
  ): Promise<void> {
    if (replyRecipientId) {
      if (replyRecipientId !== authorId) {
        emitAppEvent('feed.reply_received', { recipientId: replyRecipientId, actorId: authorId, postId: targetId, commentId });
      }
      return;
    }
    const ownerId =
      targetType === 'post'
        ? (await this.postRepo.findById(targetId))?.authorId.toString()
        : (await this.portfolioProjectRepo.findById(targetId))?.ownerId.toString();
    if (ownerId && ownerId !== authorId) {
      emitAppEvent('feed.comment_received', { recipientId: ownerId, actorId: authorId, postId: targetId, commentId });
    }
  }

  async editComment(userId: string, commentId: string, text: string): Promise<CommentDto> {
    const comment = await this.requireComment(commentId);
    assertOwnership(comment.authorId, userId, 'You can only edit your own comments');

    const mentionedUserIds = await resolveMentions(text, this.userRepo);
    const updated = await this.commentRepo.updateText(
      commentId,
      text,
      mentionedUserIds.map((id) => new Types.ObjectId(id)),
    );
    if (!updated) {
      throw ApiError.notFound('Comment not found');
    }
    return toCommentDto(updated);
  }

  async deleteComment(userId: string, commentId: string): Promise<void> {
    const comment = await this.requireComment(commentId);
    assertOwnership(comment.authorId, userId, 'You can only delete your own comments');

    // Cascade: deleting a top-level comment removes its replies too, mirroring
    // the cascade-delete precedent set by PortfolioProject → PortfolioMedia.
    let removedCount = 1;
    if (!comment.parentCommentId) {
      const replies = await this.commentRepo.listReplies(commentId, null, MAX_REPLIES_PER_DELETE_SWEEP);
      await Promise.all(replies.map((reply) => this.commentRepo.deleteById(reply.id as string)));
      removedCount += replies.length;
    } else {
      await this.commentRepo.incrementRepliesCount(comment.parentCommentId.toString(), -1);
    }

    await this.commentRepo.deleteById(commentId);
    await this.adjustEngagementCount(
      comment.targetType,
      comment.targetId.toString(),
      'commentsCount',
      -removedCount,
    );
  }

  async listTopLevelComments(
    targetType: CommentTargetType,
    targetId: string,
    query: { cursor?: string; limit?: number },
  ): Promise<CursorPaginatedResult<CommentDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.commentRepo.listTopLevel(targetType, targetId, cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );
    return { items: page.items.map(toCommentDto), nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  async listReplies(
    parentCommentId: string,
    query: { cursor?: string; limit?: number },
  ): Promise<CursorPaginatedResult<CommentDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.commentRepo.listReplies(parentCommentId, cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );
    return { items: page.items.map(toCommentDto), nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  // ------------------------------------------------------------- helpers

  private async requireComment(id: string): Promise<CommentDocument> {
    const comment = await this.commentRepo.findById(id);
    if (!comment) {
      throw ApiError.notFound('Comment not found');
    }
    return comment;
  }

  private async adjustEngagementCount(
    targetType: 'post' | 'portfolioProject',
    targetId: string,
    field: 'likesCount' | 'commentsCount' | 'bookmarksCount',
    delta: number,
  ): Promise<void> {
    if (targetType === 'post') {
      await this.postRepo.incrementCount(targetId, field, delta);
      // Posts alone carry a trending score — it must stay derived from the
      // counters it's computed from, so every write that moves a counter
      // refreshes it immediately rather than waiting for a background job.
      await refreshPostTrendingScore(this.postRepo, targetId);
    } else {
      await this.portfolioProjectRepo.incrementEngagementCount(targetId, field, delta);
    }
  }

  /** 404s (not 403) for a target that doesn't exist or isn't visible to this user — never confirms existence to a stranger. */
  private async assertTargetVisible(
    targetType: 'post' | 'portfolioProject',
    targetId: string,
    requestingUserId?: string,
  ): Promise<void> {
    if (targetType === 'post') {
      const post = await this.postRepo.findById(targetId);
      if (!post || post.status !== 'published') {
        throw ApiError.notFound('Post not found');
      }
      if (post.visibility === 'public') {
        return;
      }
      if (requestingUserId && post.authorId.toString() === requestingUserId) {
        return;
      }
      if (requestingUserId && (await this.followRepo.exists(requestingUserId, post.authorId.toString()))) {
        return;
      }
      throw ApiError.notFound('Post not found');
    }

    const project = await this.portfolioProjectRepo.findById(targetId);
    if (!project) {
      throw ApiError.notFound('Portfolio project not found');
    }
    assertVisible(project.visibility === 'public', project.ownerId, requestingUserId, 'Portfolio project not found');
  }
}

export const interactionService = new InteractionService();
