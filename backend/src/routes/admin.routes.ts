import { Router } from 'express';
import { UserRole } from '@sawaar/shared';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { roleGuard } from '@middleware/roleGuard';
import { permissionGuard } from '@middleware/permissionGuard';
import { adminRateLimiter } from '@middleware/rateLimiter';
import {
  adminJobFiltersQuerySchema,
  adminUserFiltersQuerySchema,
  assignRoleSchema,
  auditLogQuerySchema,
  jobApplicationsQuerySchema,
  jobIdParamSchema,
  moderateContentSchema,
  moderationFeedQuerySchema,
  moderationTargetParamSchema,
  paginationQuerySchema,
  reportFiltersQuerySchema,
  reportIdParamSchema,
  reviewReportSchema,
  setJobStatusSchema,
  setVerifiedSchema,
  suspendUserSchema,
  updateConfigurationSchema,
  userIdParamSchema,
} from '@validators/admin.dto';
import * as adminController from '@controllers/admin.controller';

/**
 * Every route here requires an ADMIN or SUPER_ADMIN account (roleGuard),
 * scoped further per-route: `permissionGuard('admin:...')` for the
 * day-to-day capabilities ADMIN already has (see utils/permissions.ts),
 * `roleGuard(UserRole.SUPER_ADMIN)` alone for the handful of actions
 * reserved for SUPER_ADMIN's wildcard (role assignment, account deletion,
 * platform configuration) — re-asserted a second time inside the relevant
 * service methods themselves (defense in depth), never relying on the route
 * guard alone.
 */
const router = Router();

router.use(adminRateLimiter);
router.use(authGuard);
router.use(roleGuard(UserRole.ADMIN, UserRole.SUPER_ADMIN));

// ---- Dashboard ----
router.get('/dashboard', permissionGuard('admin:dashboard:view'), asyncHandler(adminController.getDashboard));

// ---- User Management ----
router.get(
  '/users',
  permissionGuard('admin:users:view'),
  validateRequest(adminUserFiltersQuerySchema, 'query'),
  asyncHandler(adminController.listUsers),
);
router.get(
  '/users/:id/activity',
  permissionGuard('admin:users:view'),
  validateRequest(userIdParamSchema, 'params'),
  asyncHandler(adminController.getUserActivity),
);
router.post(
  '/users/:id/suspend',
  permissionGuard('admin:users:manage'),
  validateRequest(userIdParamSchema, 'params'),
  validateRequest(suspendUserSchema, 'body'),
  asyncHandler(adminController.suspendUser),
);
router.post(
  '/users/:id/reactivate',
  permissionGuard('admin:users:manage'),
  validateRequest(userIdParamSchema, 'params'),
  asyncHandler(adminController.reactivateUser),
);
router.post(
  '/users/:id/verify',
  permissionGuard('admin:users:manage'),
  validateRequest(userIdParamSchema, 'params'),
  validateRequest(setVerifiedSchema, 'body'),
  asyncHandler(adminController.setUserVerified),
);
router.post(
  '/users/:id/reset-password',
  permissionGuard('admin:users:manage'),
  validateRequest(userIdParamSchema, 'params'),
  asyncHandler(adminController.resetUserPassword),
);
router.patch(
  '/users/:id/role',
  roleGuard(UserRole.SUPER_ADMIN),
  validateRequest(userIdParamSchema, 'params'),
  validateRequest(assignRoleSchema, 'body'),
  asyncHandler(adminController.assignUserRole),
);
router.delete(
  '/users/:id',
  roleGuard(UserRole.SUPER_ADMIN),
  validateRequest(userIdParamSchema, 'params'),
  asyncHandler(adminController.deleteUser),
);

// ---- Content Moderation ----
router.get(
  '/moderation/recent',
  permissionGuard('admin:content:moderate'),
  validateRequest(moderationFeedQuerySchema, 'query'),
  asyncHandler(adminController.listRecentModerationActions),
);
router.post(
  '/moderation/:targetType/:targetId',
  permissionGuard('admin:content:moderate'),
  validateRequest(moderationTargetParamSchema, 'params'),
  validateRequest(moderateContentSchema, 'body'),
  asyncHandler(adminController.moderateContent),
);
router.get(
  '/moderation/:targetType/:targetId/history',
  permissionGuard('admin:content:moderate'),
  validateRequest(moderationTargetParamSchema, 'params'),
  asyncHandler(adminController.getModerationHistory),
);

// ---- Job Moderation ----
router.get(
  '/jobs',
  permissionGuard('admin:jobs:moderate'),
  validateRequest(adminJobFiltersQuerySchema, 'query'),
  asyncHandler(adminController.listJobs),
);
router.get(
  '/jobs/expired',
  permissionGuard('admin:jobs:moderate'),
  validateRequest(paginationQuerySchema, 'query'),
  asyncHandler(adminController.listExpiredJobs),
);
router.patch(
  '/jobs/:id/status',
  permissionGuard('admin:jobs:moderate'),
  validateRequest(jobIdParamSchema, 'params'),
  validateRequest(setJobStatusSchema, 'body'),
  asyncHandler(adminController.setJobStatus),
);
router.get(
  '/jobs/:id/applications',
  permissionGuard('admin:jobs:moderate'),
  validateRequest(jobIdParamSchema, 'params'),
  validateRequest(jobApplicationsQuerySchema, 'query'),
  asyncHandler(adminController.listJobApplications),
);

// ---- Report Management ----
router.get(
  '/reports',
  permissionGuard('admin:reports:manage'),
  validateRequest(reportFiltersQuerySchema, 'query'),
  asyncHandler(adminController.listReports),
);
router.post(
  '/reports/:id/resolve',
  permissionGuard('admin:reports:manage'),
  validateRequest(reportIdParamSchema, 'params'),
  validateRequest(reviewReportSchema, 'body'),
  asyncHandler(adminController.resolveReport),
);
router.post(
  '/reports/:id/dismiss',
  permissionGuard('admin:reports:manage'),
  validateRequest(reportIdParamSchema, 'params'),
  validateRequest(reviewReportSchema, 'body'),
  asyncHandler(adminController.dismissReport),
);

// ---- AI Monitoring ----
router.get('/ai/monitoring', permissionGuard('admin:ai:monitor'), asyncHandler(adminController.getAiMonitoring));

// ---- Platform Settings (SUPER_ADMIN only) ----
router.get('/settings', roleGuard(UserRole.SUPER_ADMIN), asyncHandler(adminController.getConfiguration));
router.patch(
  '/settings',
  roleGuard(UserRole.SUPER_ADMIN),
  validateRequest(updateConfigurationSchema, 'body'),
  asyncHandler(adminController.updateConfiguration),
);

// ---- Audit Logs ----
router.get(
  '/audit-logs',
  permissionGuard('admin:audit:view'),
  validateRequest(auditLogQuerySchema, 'query'),
  asyncHandler(adminController.listAuditLogs),
);

export default router;
