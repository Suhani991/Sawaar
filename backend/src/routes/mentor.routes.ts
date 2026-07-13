import { Router } from 'express';
import { UserRole } from '@sawaar/shared';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { roleGuard } from '@middleware/roleGuard';
import { mentorRateLimiter } from '@middleware/rateLimiter';
import {
  chatSchema,
  conversationIdParamSchema,
  listConversationsQuerySchema,
  runTaskSchema,
  taskParamSchema,
} from '@validators/mentor.dto';
import * as mentorController from '@controllers/mentor.controller';

/**
 * Style Mentor. Designer-only, and every route derives the owner from the JWT —
 * there is no user id in any path or body, so one designer's advice or transcript
 * simply cannot be addressed by another. Conversation reads additionally check
 * ownership in the service (403), because a conversation id *is* client-supplied.
 *
 * The rate limiter sits in front of every AI-invoking route; the read-only history
 * routes are exempt, since serving a stored transcript costs nothing.
 */
const router = Router();

const designerOnly = [authGuard, roleGuard(UserRole.DESIGNER)] as const;

// The six structured features: /mentor/tasks/portfolio_review, /career_roadmap, …
router.post(
  '/tasks/:task',
  ...designerOnly,
  mentorRateLimiter,
  validateRequest(taskParamSchema, 'params'),
  validateRequest(runTaskSchema, 'body'),
  asyncHandler(mentorController.runTask),
);

router.get('/recommendations', ...designerOnly, asyncHandler(mentorController.listRecommendations));

// Grounded conversation.
router.post(
  '/chat',
  ...designerOnly,
  mentorRateLimiter,
  validateRequest(chatSchema, 'body'),
  asyncHandler(mentorController.chat),
);

router.get(
  '/conversations',
  ...designerOnly,
  validateRequest(listConversationsQuerySchema, 'query'),
  asyncHandler(mentorController.listConversations),
);

router.get(
  '/conversations/:id',
  ...designerOnly,
  validateRequest(conversationIdParamSchema, 'params'),
  asyncHandler(mentorController.getTranscript),
);

router.delete(
  '/conversations/:id',
  ...designerOnly,
  validateRequest(conversationIdParamSchema, 'params'),
  asyncHandler(mentorController.deleteConversation),
);

export default router;
