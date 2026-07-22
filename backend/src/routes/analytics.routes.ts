import { Router } from 'express';
import { UserRole } from '@sawaar/shared';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { roleGuard } from '@middleware/roleGuard';
import { analyticsRateLimiter } from '@middleware/rateLimiter';
import { analyticsIdParamSchema, exportQuerySchema } from '@validators/analytics.dto';
import * as analyticsController from '@controllers/analytics.controller';

const router = Router();

router.use(analyticsRateLimiter);
router.use(authGuard);

// ---- Designer Analytics ----
router.get('/designer', roleGuard(UserRole.DESIGNER), asyncHandler(analyticsController.getDesignerAnalytics));
router.get(
  '/designer/export',
  roleGuard(UserRole.DESIGNER),
  validateRequest(exportQuerySchema, 'query'),
  asyncHandler(analyticsController.exportDesignerAnalytics),
);
// Admin-only "view another designer's dashboard" — must stay after the static
// `/designer` and `/designer/export` routes above, or Express would match
// those literal segments as this route's `:id` param instead.
router.get(
  '/designer/:id',
  roleGuard(UserRole.ADMIN),
  validateRequest(analyticsIdParamSchema, 'params'),
  asyncHandler(analyticsController.getDesignerAnalytics),
);

// ---- Recruiter Analytics ----
router.get('/recruiter', roleGuard(UserRole.RECRUITER), asyncHandler(analyticsController.getRecruiterAnalytics));
router.get(
  '/recruiter/export',
  roleGuard(UserRole.RECRUITER),
  validateRequest(exportQuerySchema, 'query'),
  asyncHandler(analyticsController.exportRecruiterAnalytics),
);
router.get(
  '/recruiter/:id',
  roleGuard(UserRole.ADMIN),
  validateRequest(analyticsIdParamSchema, 'params'),
  asyncHandler(analyticsController.getRecruiterAnalytics),
);

// ---- Community Analytics ----
// Platform-wide and identical for every viewer — any authenticated role may read it, no roleGuard needed.
router.get('/community', asyncHandler(analyticsController.getCommunityAnalytics));
router.get(
  '/community/export',
  validateRequest(exportQuerySchema, 'query'),
  asyncHandler(analyticsController.exportCommunityAnalytics),
);

export default router;
