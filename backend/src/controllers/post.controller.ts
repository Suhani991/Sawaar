import type { Request, Response } from 'express';
import { postService } from '@services/post.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type { CreatePostDto, UpdatePostDto } from '@validators/post.dto';

export async function createPost(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const dto = req.validated?.body as CreatePostDto;
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const post = await postService.createPost(userId, dto, files);
  ApiResponse.created(res, post, 'Post created');
}

export async function getPost(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const post = await postService.getPost(id, req.user?.id);
  ApiResponse.ok(res, post);
}

export async function updatePost(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const dto = req.validated?.body as UpdatePostDto;
  const post = await postService.updatePost(userId, id, dto);
  ApiResponse.ok(res, post, 'Post updated');
}

export async function deletePost(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await postService.deletePost(userId, id);
  ApiResponse.noContent(res);
}

export async function publishPost(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const post = await postService.publishPost(userId, id);
  ApiResponse.ok(res, post, 'Post published');
}

export async function sharePost(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  await postService.incrementShareCount(id);
  ApiResponse.ok(res, { shared: true });
}

export async function listMyPosts(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await postService.listMyPosts(userId, query);
  ApiResponse.ok(res, result);
}

export async function getLatestFeed(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await postService.getLatestFeed(query, req.user?.id);
  ApiResponse.ok(res, result);
}

export async function getFollowingFeed(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await postService.getFollowingFeed(userId, query);
  ApiResponse.ok(res, result);
}

export async function getTrendingFeed(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await postService.getTrendingFeed(query, req.user?.id);
  ApiResponse.ok(res, result);
}

export async function getRecommendedFeed(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await postService.getRecommendedFeed(userId, query);
  ApiResponse.ok(res, result);
}

export async function getEditorsPicksFeed(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await postService.getEditorsPicksFeed(query, req.user?.id);
  ApiResponse.ok(res, result);
}

export async function searchPosts(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as { q: string; cursor?: string; limit?: number };
  const result = await postService.searchPosts(query.q, query, req.user?.id);
  ApiResponse.ok(res, result);
}

export async function getTrendingHashtags(_req: Request, res: Response): Promise<void> {
  const tags = await postService.getTrendingHashtags();
  ApiResponse.ok(res, tags);
}
