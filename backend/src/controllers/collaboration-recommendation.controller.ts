import type { Request, Response } from 'express';
import { collaborationRecommendationService } from '@services/collaboration-recommendation.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';

export async function getRecommendedCollaborators(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id: collaborationId } = req.validated?.params as { id: string };
  const recommendations = await collaborationRecommendationService.getRecommendedCollaborators(userId, collaborationId);
  ApiResponse.ok(res, recommendations);
}

export async function getPopularCollaborations(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as { page?: number; limit?: number };
  const result = await collaborationRecommendationService.getPopularCollaborations(query);
  ApiResponse.ok(res, result);
}

export async function getSuggestedSkills(_req: Request, res: Response): Promise<void> {
  const skills = await collaborationRecommendationService.getSuggestedSkills();
  ApiResponse.ok(res, skills);
}
