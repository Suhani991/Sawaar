import type { Request, Response } from 'express';
import { portfolioMediaService } from '@services/portfolio-media.service';
import { ApiResponse } from '@utils/ApiResponse';
import { ApiError } from '@utils/ApiError';

function requireUserId(req: Request): string {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export async function uploadMedia(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id: projectId } = req.validated?.params as { id: string };
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];

  if (files.length === 0) {
    throw ApiError.badRequest('At least one file is required (field name "files")');
  }

  const media = await portfolioMediaService.uploadMedia(userId, projectId, files);
  ApiResponse.created(res, media, 'Media uploaded');
}

export async function replaceMedia(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { mediaId } = req.validated?.params as { mediaId: string };

  if (!req.file) {
    throw ApiError.badRequest('No file was uploaded');
  }

  const media = await portfolioMediaService.replaceMedia(userId, mediaId, req.file);
  ApiResponse.ok(res, media, 'Media replaced');
}

export async function deleteMedia(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { mediaId } = req.validated?.params as { mediaId: string };
  await portfolioMediaService.deleteMedia(userId, mediaId);
  ApiResponse.noContent(res);
}
