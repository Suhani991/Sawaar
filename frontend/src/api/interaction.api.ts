import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, CursorPaginatedResult } from '@sawaar/shared';
import type { Comment, CommentTargetType, FeedQuery } from '@/types/feed.types';

type LikeTargetType = CommentTargetType | 'comment';
type BookmarkTargetType = 'post' | 'portfolioProject' | 'job';

function targetBasePath(targetType: CommentTargetType, id: string): string {
  return targetType === 'post' ? `/posts/${id}` : `/portfolio-projects/${id}`;
}

function bookmarkBasePath(targetType: BookmarkTargetType, id: string): string {
  if (targetType === 'job') {
    return `/jobs/${id}`;
  }
  return targetBasePath(targetType, id);
}

export const interactionApi = {
  async toggleLike(targetType: LikeTargetType, id: string): Promise<{ liked: boolean }> {
    const path = targetType === 'comment' ? `/comments/${id}/like` : `${targetBasePath(targetType, id)}/like`;
    const { data } = await axiosClient.post<ApiSuccessResponse<{ liked: boolean }>>(path);
    return data.data;
  },

  async toggleBookmark(targetType: BookmarkTargetType, id: string): Promise<{ bookmarked: boolean }> {
    const { data } = await axiosClient.post<ApiSuccessResponse<{ bookmarked: boolean }>>(
      `${bookmarkBasePath(targetType, id)}/bookmark`,
    );
    return data.data;
  },

  async createComment(
    targetType: CommentTargetType,
    targetId: string,
    text: string,
    parentCommentId?: string,
  ): Promise<Comment> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Comment>>(
      `${targetBasePath(targetType, targetId)}/comments`,
      { text, parentCommentId },
    );
    return data.data;
  },

  async listComments(
    targetType: CommentTargetType,
    targetId: string,
    query: FeedQuery = {},
  ): Promise<CursorPaginatedResult<Comment>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Comment>>>(
      `${targetBasePath(targetType, targetId)}/comments`,
      { params: query },
    );
    return data.data;
  },

  async listReplies(commentId: string, query: FeedQuery = {}): Promise<CursorPaginatedResult<Comment>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Comment>>>(
      `/comments/${commentId}/replies`,
      { params: query },
    );
    return data.data;
  },

  async editComment(commentId: string, text: string): Promise<Comment> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Comment>>(`/comments/${commentId}`, { text });
    return data.data;
  },

  async deleteComment(commentId: string): Promise<void> {
    await axiosClient.delete(`/comments/${commentId}`);
  },

  async listMyBookmarks(
    targetType: BookmarkTargetType | undefined,
    query: FeedQuery = {},
  ): Promise<CursorPaginatedResult<{ targetType: BookmarkTargetType; targetId: string; createdAt: string }>> {
    const { data } = await axiosClient.get<
      ApiSuccessResponse<CursorPaginatedResult<{ targetType: BookmarkTargetType; targetId: string; createdAt: string }>>
    >('/bookmarks/me', { params: { targetType, ...query } });
    return data.data;
  },
};
