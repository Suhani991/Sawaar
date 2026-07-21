import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { messagingRateLimiter, uploadRateLimiter } from '@middleware/rateLimiter';
import { uploadMessageAttachments } from '@middleware/upload';
import { conversationIdParamSchema } from '@validators/conversation.dto';
import {
  attachmentMessageBodySchema,
  editMessageSchema,
  forwardMessageSchema,
  listMessagesQuerySchema,
  markReadSchema,
  messageIdParamSchema,
  reactionSchema,
  searchMessagesQuerySchema,
  sendMessageSchema,
} from '@validators/message.dto';
import * as messageController from '@controllers/message.controller';

/** Mounted with { mergeParams: true } at /conversations/:id/messages — history + write paths for one conversation. */
export const conversationMessagesRouter = Router({ mergeParams: true });

conversationMessagesRouter.get(
  '/',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  validateRequest(listMessagesQuerySchema, 'query'),
  asyncHandler(messageController.listMessages),
);

conversationMessagesRouter.post(
  '/',
  authGuard,
  messagingRateLimiter,
  validateRequest(conversationIdParamSchema, 'params'),
  validateRequest(sendMessageSchema, 'body'),
  asyncHandler(messageController.sendMessage),
);

conversationMessagesRouter.post(
  '/attachments',
  authGuard,
  uploadRateLimiter,
  uploadMessageAttachments,
  validateRequest(conversationIdParamSchema, 'params'),
  validateRequest(attachmentMessageBodySchema, 'body'),
  asyncHandler(messageController.sendAttachmentMessage),
);

conversationMessagesRouter.post(
  '/read',
  authGuard,
  validateRequest(conversationIdParamSchema, 'params'),
  validateRequest(markReadSchema, 'body'),
  asyncHandler(messageController.markRead),
);

// Mounted at /messages — operations keyed by a message's own id + global search.
export const messageByIdRouter = Router();

messageByIdRouter.get(
  '/search',
  authGuard,
  validateRequest(searchMessagesQuerySchema, 'query'),
  asyncHandler(messageController.searchMessages),
);

messageByIdRouter.patch(
  '/:messageId',
  authGuard,
  messagingRateLimiter,
  validateRequest(messageIdParamSchema, 'params'),
  validateRequest(editMessageSchema, 'body'),
  asyncHandler(messageController.editMessage),
);

messageByIdRouter.delete(
  '/:messageId',
  authGuard,
  validateRequest(messageIdParamSchema, 'params'),
  asyncHandler(messageController.deleteMessage),
);

messageByIdRouter.post(
  '/:messageId/forward',
  authGuard,
  messagingRateLimiter,
  validateRequest(messageIdParamSchema, 'params'),
  validateRequest(forwardMessageSchema, 'body'),
  asyncHandler(messageController.forwardMessage),
);

messageByIdRouter.post(
  '/:messageId/reactions',
  authGuard,
  messagingRateLimiter,
  validateRequest(messageIdParamSchema, 'params'),
  validateRequest(reactionSchema, 'body'),
  asyncHandler(messageController.toggleReaction),
);
