import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { bookmarkFeedQuerySchema } from '@validators/interaction.dto';
import * as interactionController from '@controllers/interaction.controller';

const router = Router();

router.get(
  '/me',
  authGuard,
  validateRequest(bookmarkFeedQuerySchema, 'query'),
  asyncHandler(interactionController.listMyBookmarks),
);

export default router;
