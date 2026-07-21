import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { engagementRateLimiter } from '@middleware/rateLimiter';
import {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
  searchNotificationsQuerySchema,
  updatePreferencesSchema,
} from '@validators/notification.dto';
import * as notificationController from '@controllers/notification.controller';

const router = Router();

router.get(
  '/',
  authGuard,
  validateRequest(listNotificationsQuerySchema, 'query'),
  asyncHandler(notificationController.listNotifications),
);

router.get(
  '/search',
  authGuard,
  validateRequest(searchNotificationsQuerySchema, 'query'),
  asyncHandler(notificationController.searchNotifications),
);

router.get('/unread-count', authGuard, asyncHandler(notificationController.getUnreadCount));

router.get('/preferences', authGuard, asyncHandler(notificationController.getPreferences));
router.patch(
  '/preferences',
  authGuard,
  engagementRateLimiter,
  validateRequest(updatePreferencesSchema, 'body'),
  asyncHandler(notificationController.updatePreferences),
);

router.post('/mark-all-read', authGuard, engagementRateLimiter, asyncHandler(notificationController.markAllRead));

router.post(
  '/:id/read',
  authGuard,
  engagementRateLimiter,
  validateRequest(notificationIdParamSchema, 'params'),
  asyncHandler(notificationController.markRead),
);

router.post(
  '/:id/archive',
  authGuard,
  engagementRateLimiter,
  validateRequest(notificationIdParamSchema, 'params'),
  asyncHandler(notificationController.archiveNotification),
);

router.post(
  '/:id/unarchive',
  authGuard,
  engagementRateLimiter,
  validateRequest(notificationIdParamSchema, 'params'),
  asyncHandler(notificationController.unarchiveNotification),
);

router.delete(
  '/:id',
  authGuard,
  validateRequest(notificationIdParamSchema, 'params'),
  asyncHandler(notificationController.deleteNotification),
);

export default router;
