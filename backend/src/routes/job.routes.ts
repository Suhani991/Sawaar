import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { optionalAuth } from '@middleware/optionalAuth';
import { permissionGuard } from '@middleware/permissionGuard';
import { engagementRateLimiter } from '@middleware/rateLimiter';
import {
  createJobSchema,
  jobIdParamSchema,
  listMyJobsQuerySchema,
  listPublicJobsQuerySchema,
  updateJobSchema,
} from '@validators/job.dto';
import { targetIdParamSchema } from '@validators/interaction.dto';
import * as jobController from '@controllers/job.controller';
import { createToggleBookmarkHandler } from '@controllers/interaction.controller';
import jobRecommendationRoutes from '@routes/job-recommendation.routes';
import jobApplicationRoutes from '@routes/job-application.routes';
import jobAnalyticsRoutes from '@routes/job-analytics.routes';

const router = Router();
const toggleJobBookmark = createToggleBookmarkHandler('job');

router.post(
  '/',
  authGuard,
  permissionGuard('job:create'),
  validateRequest(createJobSchema, 'body'),
  asyncHandler(jobController.createJob),
);

router.get(
  '/',
  validateRequest(listPublicJobsQuerySchema, 'query'),
  asyncHandler(jobController.listPublicJobs),
);

// /me must be registered before the generic /:id catch-all.
router.get(
  '/me',
  authGuard,
  validateRequest(listMyJobsQuerySchema, 'query'),
  asyncHandler(jobController.listMyJobs),
);

router.get(
  '/:id',
  validateRequest(jobIdParamSchema, 'params'),
  optionalAuth,
  asyncHandler(jobController.getJob),
);

router.patch(
  '/:id',
  authGuard,
  validateRequest(jobIdParamSchema, 'params'),
  validateRequest(updateJobSchema, 'body'),
  asyncHandler(jobController.updateJob),
);

router.delete(
  '/:id',
  authGuard,
  validateRequest(jobIdParamSchema, 'params'),
  asyncHandler(jobController.deleteJob),
);

router.post(
  '/:id/publish',
  authGuard,
  validateRequest(jobIdParamSchema, 'params'),
  asyncHandler(jobController.publishJob),
);

router.post(
  '/:id/unpublish',
  authGuard,
  validateRequest(jobIdParamSchema, 'params'),
  asyncHandler(jobController.unpublishJob),
);

router.post(
  '/:id/archive',
  authGuard,
  validateRequest(jobIdParamSchema, 'params'),
  asyncHandler(jobController.archiveJob),
);

router.post(
  '/:id/duplicate',
  authGuard,
  validateRequest(jobIdParamSchema, 'params'),
  asyncHandler(jobController.duplicateJob),
);

router.post(
  '/:id/bookmark',
  authGuard,
  permissionGuard('job:save'),
  engagementRateLimiter,
  validateRequest(targetIdParamSchema, 'params'),
  asyncHandler(toggleJobBookmark),
);

// TalentMatch recommendation endpoints, scoped under a job (/jobs/:id/recommendations/*).
router.use('/:id/recommendations', jobRecommendationRoutes);

// Application create/list-applicants, scoped under a job (/jobs/:id/applications, /jobs/:id/applicants).
router.use('/:id', jobApplicationRoutes);

// Job analytics, scoped under a job (/jobs/:id/analytics).
router.use('/:id/analytics', jobAnalyticsRoutes);

export default router;
