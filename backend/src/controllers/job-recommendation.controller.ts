import type { Request, Response } from 'express';
import { talentMatchService } from '@services/talentmatch.service';
import { ApiResponse } from '@utils/ApiResponse';
import { ApiError } from '@utils/ApiError';
import type { ListRecommendationsQueryDto } from '@validators/job-recommendation.dto';

function requireUserId(req: Request): string {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export async function generateRecommendations(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id: jobId } = req.validated?.params as { id: string };
  const result = await talentMatchService.generateRecommendations(recruiterId, jobId, {
    force: false,
  });
  ApiResponse.ok(res, result, result.skipped ? 'Recommendations already up to date' : 'Recommendations generated');
}

export async function refreshRecommendations(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id: jobId } = req.validated?.params as { id: string };
  const result = await talentMatchService.generateRecommendations(recruiterId, jobId, {
    force: true,
  });
  ApiResponse.ok(res, result, 'Recommendations refreshed');
}

export async function listTopCandidates(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id: jobId } = req.validated?.params as { id: string };
  const query = req.validated?.query as ListRecommendationsQueryDto;

  const result = await talentMatchService.getTopCandidates(
    recruiterId,
    jobId,
    { minScore: query.minScore, interviewPriority: query.interviewPriority },
    query.sort,
    query,
  );
  ApiResponse.ok(res, result);
}

export async function getRecommendationDetail(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const detail = await talentMatchService.getRecommendationDetail(recruiterId, id);
  ApiResponse.ok(res, detail);
}

export async function explainRecommendation(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const explanation = await talentMatchService.explainRecommendation(recruiterId, id);
  ApiResponse.ok(res, explanation);
}
