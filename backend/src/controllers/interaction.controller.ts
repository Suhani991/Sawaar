import type { Request, Response } from 'express';
import { interactionService } from '@services/interaction.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type { LikeTargetType } from '@models/like.model';
import type { BookmarkTargetType } from '@models/bookmark.model';
import type { CommentTargetType } from '@models/comment.model';
import type { CreateCommentDto, UpdateCommentDto } from '@validators/interaction.dto';

/**
 * Like/Bookmark/Comment routes are registered once per resource (Post,
 * PortfolioProject) but share the exact same handler logic — the
 * `targetType` differs only by which route table mounted it. Factories
 * close over that fixed targetType so routes/post.routes.ts and
 * routes/portfolio.routes.ts can each mount the same underlying behavior
 * without duplicating a controller function per resource.
 */
export function createToggleLikeHandler(targetType: LikeTargetType) {
  return async function toggleLike(req: Request, res: Response): Promise<void> {
    const userId = requireUserId(req);
    const { id } = req.validated?.params as { id: string };
    const result = await interactionService.toggleLike(userId, targetType, id);
    ApiResponse.ok(res, result);
  };
}

export function createToggleBookmarkHandler(targetType: BookmarkTargetType) {
  return async function toggleBookmark(req: Request, res: Response): Promise<void> {
    const userId = requireUserId(req);
    const { id } = req.validated?.params as { id: string };
    const result = await interactionService.toggleBookmark(userId, targetType, id);
    ApiResponse.ok(res, result);
  };
}

export function createCreateCommentHandler(targetType: CommentTargetType) {
  return async function createComment(req: Request, res: Response): Promise<void> {
    const userId = requireUserId(req);
    const { id } = req.validated?.params as { id: string };
    const dto = req.validated?.body as CreateCommentDto;
    const comment = await interactionService.createComment(userId, targetType, id, dto.text, dto.parentCommentId);
    ApiResponse.created(res, comment, 'Comment posted');
  };
}

export function createListCommentsHandler(targetType: CommentTargetType) {
  return async function listComments(req: Request, res: Response): Promise<void> {
    const { id } = req.validated?.params as { id: string };
    const query = req.validated?.query as { cursor?: string; limit?: number };
    const result = await interactionService.listTopLevelComments(targetType, id, query);
    ApiResponse.ok(res, result);
  };
}

export async function listReplies(req: Request, res: Response): Promise<void> {
  const { commentId } = req.validated?.params as { commentId: string };
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await interactionService.listReplies(commentId, query);
  ApiResponse.ok(res, result);
}

export async function editComment(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { commentId } = req.validated?.params as { commentId: string };
  const dto = req.validated?.body as UpdateCommentDto;
  const comment = await interactionService.editComment(userId, commentId, dto.text);
  ApiResponse.ok(res, comment, 'Comment updated');
}

export async function deleteComment(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { commentId } = req.validated?.params as { commentId: string };
  await interactionService.deleteComment(userId, commentId);
  ApiResponse.noContent(res);
}

export async function toggleCommentLike(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { commentId } = req.validated?.params as { commentId: string };
  const result = await interactionService.toggleLike(userId, 'comment', commentId);
  ApiResponse.ok(res, result);
}

export async function listMyBookmarks(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as { targetType?: BookmarkTargetType; cursor?: string; limit?: number };
  const result = await interactionService.listMyBookmarks(userId, query.targetType, query);
  ApiResponse.ok(res, result);
}
