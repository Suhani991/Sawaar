import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, CursorPaginatedResult } from '@sawaar/shared';
import type { CreatePostPayload, FeedQuery, Post, UpdatePostPayload } from '@/types/feed.types';

function buildCreatePostFormData(payload: CreatePostPayload, files: File[]): FormData {
  const formData = new FormData();
  formData.append('postType', payload.postType);
  if (payload.text) formData.append('text', payload.text);
  if (payload.linkedPortfolioProjectId) {
    formData.append('linkedPortfolioProjectId', payload.linkedPortfolioProjectId);
  }
  if (payload.visibility) formData.append('visibility', payload.visibility);
  if (payload.status) formData.append('status', payload.status);
  // Repeating the same field name (not `hashtags[]`) is what makes multer/busboy
  // populate req.body.hashtags as a string array rather than a single string.
  payload.hashtags?.forEach((tag) => formData.append('hashtags', tag));
  files.forEach((file) => formData.append('files', file));
  return formData;
}

export const postApi = {
  async createPost(payload: CreatePostPayload, files: File[] = []): Promise<Post> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Post>>(
      '/posts',
      buildCreatePostFormData(payload, files),
    );
    return data.data;
  },

  async getPost(id: string): Promise<Post> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Post>>(`/posts/${id}`);
    return data.data;
  },

  async updatePost(id: string, payload: UpdatePostPayload): Promise<Post> {
    const { data } = await axiosClient.patch<ApiSuccessResponse<Post>>(`/posts/${id}`, payload);
    return data.data;
  },

  async deletePost(id: string): Promise<void> {
    await axiosClient.delete(`/posts/${id}`);
  },

  async publishPost(id: string): Promise<Post> {
    const { data } = await axiosClient.post<ApiSuccessResponse<Post>>(`/posts/${id}/publish`);
    return data.data;
  },

  async sharePost(id: string): Promise<{ shared: boolean }> {
    const { data } = await axiosClient.post<ApiSuccessResponse<{ shared: boolean }>>(`/posts/${id}/share`);
    return data.data;
  },

  async listMyPosts(query: FeedQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>('/posts/me', {
      params: query,
    });
    return data.data;
  },

  async getLatestFeed(query: FeedQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>(
      '/posts/feed/latest',
      { params: query },
    );
    return data.data;
  },

  async getFollowingFeed(query: FeedQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>(
      '/posts/feed/following',
      { params: query },
    );
    return data.data;
  },

  async getTrendingFeed(query: FeedQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>(
      '/posts/feed/trending',
      { params: query },
    );
    return data.data;
  },

  async getRecommendedFeed(query: FeedQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>(
      '/posts/feed/recommended',
      { params: query },
    );
    return data.data;
  },

  async getEditorsPicksFeed(query: FeedQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>(
      '/posts/feed/editors-picks',
      { params: query },
    );
    return data.data;
  },

  async searchPosts(q: string, query: FeedQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>('/posts/search', {
      params: { q, ...query },
    });
    return data.data;
  },

  async getTrendingHashtags(): Promise<Array<{ tag: string; postsCount: number }>> {
    const { data } =
      await axiosClient.get<ApiSuccessResponse<Array<{ tag: string; postsCount: number }>>>(
        '/posts/hashtags/trending',
      );
    return data.data;
  },
};
