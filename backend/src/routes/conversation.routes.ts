import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { engagementRateLimiter } from '@middleware/rateLimiter';
import {
  addMembersSchema,
  conversationIdParamSchema,
  conversationMemberParamSchema,
  createDirectSchema,
  createGroupSchema,
  listConversationsQuerySchema,
  memberFlagsSchema,
  presenceQuerySchema,
  searchQuerySchema,
  sharedFilesQuerySchema,
  transferOwnershipSchema,
  updateGroupSchema,
} from '@validators/conversation.dto';
import * as conversationController from '@controllers/conversation.controller';
import * as presenceController from '@controllers/presence.controller';
import { conversationMessagesRouter } from '@routes/message.routes';

const router = Router();

// --- literal paths before the /:id catch-all ---

router.post(
  '/direct',
  authGuard,
  engagementRateLimiter,
  validateRequest(createDirectSchema, 'body'),
  asyncHandler(conversationController.createDirect),
);

router.post(
  '/groups',
  authGuard,
  engagementRateLimiter,
  validateRequest(createGroupSchema, 'body'),
  asyncHandler(conversationController.createGroup),
);

router.get(
  '/',
  authGuard,
  validateRequest(listConversationsQuerySchema, 'query'),
  asyncHandler(conversationController.listMyConversations),
);

router.get(
  '/search',
  authGuard,
  validateRequest(searchQuerySchema, 'query'),
  asyncHandler(conversationController.searchConversations),
);

router.get(
  '/presence',
  authGuard,
  validateRequest(presenceQuerySchema, 'query'),
  asyncHandler(presenceController.getPresence),
);

// --- /:id ---

router.get(
  '/:id',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  asyncHandler(conversationController.getConversation),
);

router.patch(
  '/:id',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  validateRequest(updateGroupSchema, 'body'),
  asyncHandler(conversationController.updateGroup),
);

router.delete(
  '/:id',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  asyncHandler(conversationController.deleteConversation),
);

router.patch(
  '/:id/flags',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  validateRequest(memberFlagsSchema, 'body'),
  asyncHandler(conversationController.setFlags),
);

router.get(
  '/:id/files',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  validateRequest(sharedFilesQuerySchema, 'query'),
  asyncHandler(conversationController.searchSharedFiles),
);

router.post(
  '/:id/members',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  validateRequest(addMembersSchema, 'body'),
  asyncHandler(conversationController.addMembers),
);

router.delete(
  '/:id/members/:userId',
  authGuard,
  validateRequest(conversationMemberParamSchema, 'params'),
  asyncHandler(conversationController.removeMember),
);

router.post(
  '/:id/leave',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  asyncHandler(conversationController.leaveConversation),
);

router.post(
  '/:id/transfer-ownership',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  validateRequest(transferOwnershipSchema, 'body'),
  asyncHandler(conversationController.transferOwnership),
);

// Nested message routes for a conversation.
router.use('/:id/messages', conversationMessagesRouter);

export default router;
