import { Router } from 'express';
import { UserRole } from '@sawaar/shared';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { roleGuard } from '@middleware/roleGuard';
import { permissionGuard } from '@middleware/permissionGuard';
import { uploadResume } from '@middleware/upload';
import { postCreateRateLimiter, engagementRateLimiter } from '@middleware/rateLimiter';
import { jobIdParamSchema } from '@validators/job.dto';
import {
  applicationFeedQuerySchema,
  applicationIdParamSchema,
  createApplicationSchema,
  listApplicantsQuerySchema,
  updateApplicationStatusSchema,
} from '@validators/job-application.dto';
import * as applicationController from '@controllers/job-application.controller';

/**
 * Mounted with { mergeParams: true } at /jobs/:id — creating an application
 * and listing a job's applicants are both naturally scoped to the job.
 * Application-by-id operations (get/withdraw/update-status) live on the
 * separate top-level `/applications` router below since they're addressed
 * by the application's own id, not nested under a job.
 */
const router = Router({ mergeParams: true });

router.post(
  '/applications',
  authGuard,
  permissionGuard('job:apply'),
  postCreateRateLimiter,
  uploadResume,
  validateRequest(jobIdParamSchema, 'params'),
  validateRequest(createApplicationSchema, 'body'),
  asyncHandler(applicationController.apply),
);

router.get(
  '/applicants',
  authGuard,
  roleGuard(UserRole.RECRUITER),
  validateRequest(jobIdParamSchema, 'params'),
  validateRequest(listApplicantsQuerySchema, 'query'),
  asyncHandler(applicationController.listApplicants),
);

export default router;

// Exported separately so routes/index.ts can mount it at /applications —
// these operate on a single application by its own id, not nested under a job.
export const applicationByIdRouter = Router();

applicationByIdRouter.get(
  '/me',
  authGuard,
  validateRequest(applicationFeedQuerySchema, 'query'),
  asyncHandler(applicationController.listMyApplications),
);

applicationByIdRouter.get(
  '/:applicationId',
  authGuard,
  validateRequest(applicationIdParamSchema, 'params'),
  asyncHandler(applicationController.getApplication),
);

applicationByIdRouter.delete(
  '/:applicationId',
  authGuard,
  validateRequest(applicationIdParamSchema, 'params'),
  asyncHandler(applicationController.withdraw),
);

applicationByIdRouter.patch(
  '/:applicationId/status',
  authGuard,
  permissionGuard('application:review:own'),
  engagementRateLimiter,
  validateRequest(applicationIdParamSchema, 'params'),
  validateRequest(updateApplicationStatusSchema, 'body'),
  asyncHandler(applicationController.updateApplicationStatus),
);
