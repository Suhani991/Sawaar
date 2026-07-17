import type { Request, Response } from 'express';
import { followService } from '@services/follow.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';

export async function toggleFollow(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { userId: targetUserId } = req.validated?.params as { userId: string };
  const result = await followService.toggleFollow(userId, targetUserId);
  ApiResponse.ok(res, result);
}

export async function getFollowStatus(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { userId: targetUserId } = req.validated?.params as { userId: string };
  const following = await followService.isFollowing(userId, targetUserId);
  ApiResponse.ok(res, { following });
}
