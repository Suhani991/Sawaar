import { Router } from 'express';
import { UserRole } from '@sawaar/shared';
import { asyncHandler } from '@utils/asyncHandler';
import { authGuard } from '@middleware/authGuard';
import { roleGuard } from '@middleware/roleGuard';
import * as dashboardController from '@controllers/recruiter-dashboard.controller';
import * as analyticsController from '@controllers/job-analytics.controller';

/** Recruiter-wide (not scoped to a single job) dashboard + analytics. */
const router = Router();

router.get('/dashboard', authGuard, roleGuard(UserRole.RECRUITER), asyncHandler(dashboardController.getDashboard));

router.get(
  '/analytics',
  authGuard,
  roleGuard(UserRole.RECRUITER),
  asyncHandler(analyticsController.getOverallAnalytics),
);

export default router;
