import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { engagementRateLimiter } from '@middleware/rateLimiter';
import { userIdParamSchema } from '@validators/follow.dto';
import * as followController from '@controllers/follow.controller';

const router = Router();

router.post(
  '/:userId',
  authGuard,
  engagementRateLimiter,
  validateRequest(userIdParamSchema, 'params'),
  asyncHandler(followController.toggleFollow),
);

router.get(
  '/:userId/status',
  authGuard,
  validateRequest(userIdParamSchema, 'params'),
  asyncHandler(followController.getFollowStatus),
);

export default router;
