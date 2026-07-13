import { Router } from 'express';
import { UserRole } from '@sawaar/shared';
import { asyncHandler } from '@utils/asyncHandler';
import { authGuard } from '@middleware/authGuard';
import { roleGuard } from '@middleware/roleGuard';
import { trendAnalysisRateLimiter } from '@middleware/rateLimiter';
import * as trendController from '@controllers/trend.controller';

/**
 * TrendPulse endpoints. Everything scoped to "my portfolio" — the owner is
 * always taken from the authenticated user, never from a client-supplied id,
 * so there is no ownership parameter to forge (the strongest form of the
 * ownership guarantee: the resource simply cannot be addressed cross-user).
 *
 * Analysis is designer-only; the curated trend dataset (GET /trends/latest) is
 * public reference data and needs no auth.
 */
const router = Router();

router.get('/latest', asyncHandler(trendController.getLatestTrends));

router.post(
  '/analyze',
  authGuard,
  roleGuard(UserRole.DESIGNER),
  trendAnalysisRateLimiter,
  asyncHandler(trendController.analyzePortfolio),
);

router.post(
  '/refresh',
  authGuard,
  roleGuard(UserRole.DESIGNER),
  trendAnalysisRateLimiter,
  asyncHandler(trendController.refreshAnalysis),
);

router.get(
  '/report',
  authGuard,
  roleGuard(UserRole.DESIGNER),
  asyncHandler(trendController.getTrendReport),
);

router.get(
  '/history',
  authGuard,
  roleGuard(UserRole.DESIGNER),
  asyncHandler(trendController.getTrendHistory),
);

export default router;
