import { Router } from 'express';
import { UserRole } from '@sawaar/shared';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { roleGuard } from '@middleware/roleGuard';
import { talentMatchGenerateRateLimiter } from '@middleware/rateLimiter';
import { jobIdParamSchema } from '@validators/job.dto';
import {
  listRecommendationsQuerySchema,
  recommendationIdParamSchema,
} from '@validators/job-recommendation.dto';
import * as recommendationController from '@controllers/job-recommendation.controller';

/**
 * Security per the sprint brief: TalentMatch recommendation APIs are
 * recruiter-only across the board — roleGuard here is the coarse gate,
 * TalentMatchService.assertOwnership (the job's own recruiter) is the
 * fine-grained one, same two-layer pattern used by Portfolio ownership.
 */

// Mounted with { mergeParams: true } at /jobs/:id/recommendations.
const router = Router({ mergeParams: true });

router.post(
  '/generate',
  authGuard,
  roleGuard(UserRole.RECRUITER),
  talentMatchGenerateRateLimiter,
  validateRequest(jobIdParamSchema, 'params'),
  asyncHandler(recommendationController.generateRecommendations),
);

router.post(
  '/refresh',
  authGuard,
  roleGuard(UserRole.RECRUITER),
  talentMatchGenerateRateLimiter,
  validateRequest(jobIdParamSchema, 'params'),
  asyncHandler(recommendationController.refreshRecommendations),
);

router.get(
  '/',
  authGuard,
  roleGuard(UserRole.RECRUITER),
  validateRequest(jobIdParamSchema, 'params'),
  validateRequest(listRecommendationsQuerySchema, 'query'),
  asyncHandler(recommendationController.listTopCandidates),
);

export default router;

// Exported separately so routes/index.ts can mount it at /job-recommendations
// — recommendation-detail lookups are scoped by the recommendation's own id,
// not nested under a job id.
export const recommendationByIdRouter = Router();

recommendationByIdRouter.get(
  '/:id',
  authGuard,
  roleGuard(UserRole.RECRUITER),
  validateRequest(recommendationIdParamSchema, 'params'),
  asyncHandler(recommendationController.getRecommendationDetail),
);

recommendationByIdRouter.get(
  '/:id/explain',
  authGuard,
  roleGuard(UserRole.RECRUITER),
  validateRequest(recommendationIdParamSchema, 'params'),
  asyncHandler(recommendationController.explainRecommendation),
);
