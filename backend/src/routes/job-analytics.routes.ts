import { Router } from 'express';
import { UserRole } from '@sawaar/shared';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { roleGuard } from '@middleware/roleGuard';
import { jobIdParamSchema } from '@validators/job.dto';
import * as analyticsController from '@controllers/job-analytics.controller';

/** Mounted with { mergeParams: true } at /jobs/:id/analytics. */
const router = Router({ mergeParams: true });

router.get(
  '/',
  authGuard,
  roleGuard(UserRole.RECRUITER),
  validateRequest(jobIdParamSchema, 'params'),
  asyncHandler(analyticsController.getJobAnalytics),
);

export default router;
