import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { engagementRateLimiter } from '@middleware/rateLimiter';
import { commentFeedQuerySchema, commentIdParamSchema, updateCommentSchema } from '@validators/interaction.dto';
import * as interactionController from '@controllers/interaction.controller';

const router = Router();

router.get(
  '/:commentId/replies',
  validateRequest(commentIdParamSchema, 'params'),
  validateRequest(commentFeedQuerySchema, 'query'),
  asyncHandler(interactionController.listReplies),
);

router.patch(
  '/:commentId',
  authGuard,
  validateRequest(commentIdParamSchema, 'params'),
  validateRequest(updateCommentSchema, 'body'),
  asyncHandler(interactionController.editComment),
);

router.delete(
  '/:commentId',
  authGuard,
  validateRequest(commentIdParamSchema, 'params'),
  asyncHandler(interactionController.deleteComment),
);

router.post(
  '/:commentId/like',
  authGuard,
  engagementRateLimiter,
  validateRequest(commentIdParamSchema, 'params'),
  asyncHandler(interactionController.toggleCommentLike),
);

export default router;
