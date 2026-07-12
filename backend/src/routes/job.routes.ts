import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { permissionGuard } from '@middleware/permissionGuard';
import {
  createJobSchema,
  jobIdParamSchema,
  listMyJobsQuerySchema,
  listPublicJobsQuerySchema,
  updateJobSchema,
} from '@validators/job.dto';
import * as jobController from '@controllers/job.controller';
import jobRecommendationRoutes from '@routes/job-recommendation.routes';

const router = Router();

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

router.get('/:id', validateRequest(jobIdParamSchema, 'params'), asyncHandler(jobController.getJob));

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

// TalentMatch recommendation endpoints, scoped under a job (/jobs/:id/recommendations/*).
router.use('/:id/recommendations', jobRecommendationRoutes);

export default router;
