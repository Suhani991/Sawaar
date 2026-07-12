import type { Request, Response } from 'express';
import { aiAnalysisService } from '@services/ai-analysis.service';
import { ApiResponse } from '@utils/ApiResponse';
import { ApiError } from '@utils/ApiError';

function requireUserId(req: Request): string {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export async function getAnalysis(req: Request, res: Response): Promise<void> {
  const { mediaId } = req.validated?.params as { mediaId: string };
  const analysis = await aiAnalysisService.getAnalysis(mediaId, req.user?.id);
  ApiResponse.ok(res, analysis);
}

export async function retryAnalysis(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { mediaId } = req.validated?.params as { mediaId: string };
  const analysis = await aiAnalysisService.retryAnalysis(userId, mediaId);
  ApiResponse.ok(res, analysis, 'Analysis retried');
}
