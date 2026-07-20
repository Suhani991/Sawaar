import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { engagementRateLimiter } from '@middleware/rateLimiter';
import { collaborationIdParamSchema } from '@validators/collaboration.dto';
import {
  invitationIdParamSchema,
  listCollaborationInvitationsQuerySchema,
  listInvitationsQuerySchema,
  sendInvitationSchema,
} from '@validators/collaboration-invitation.dto';
import * as invitationController from '@controllers/collaboration-invitation.controller';

/** Mounted with { mergeParams: true } at /collaborations/:id — send + the owner's invitation panel. */
const router = Router({ mergeParams: true });

router.post(
  '/',
  authGuard,
  engagementRateLimiter,
  validateRequest(collaborationIdParamSchema, 'params'),
  validateRequest(sendInvitationSchema, 'body'),
  asyncHandler(invitationController.sendInvitation),
);

router.get(
  '/',
  authGuard,
  validateRequest(collaborationIdParamSchema, 'params'),
  validateRequest(listCollaborationInvitationsQuerySchema, 'query'),
  asyncHandler(invitationController.listCollaborationInvitations),
);

export default router;

// Exported separately so routes/index.ts can mount it at /invitations —
// accept/reject/withdraw/list-mine operate on the invitation's own id, not nested under a collaboration.
export const invitationByIdRouter = Router();

invitationByIdRouter.get(
  '/me',
  authGuard,
  validateRequest(listInvitationsQuerySchema, 'query'),
  asyncHandler(invitationController.listMyInvitations),
);

invitationByIdRouter.post(
  '/:invitationId/accept',
  authGuard,
  engagementRateLimiter,
  validateRequest(invitationIdParamSchema, 'params'),
  asyncHandler(invitationController.acceptInvitation),
);

invitationByIdRouter.post(
  '/:invitationId/reject',
  authGuard,
  engagementRateLimiter,
  validateRequest(invitationIdParamSchema, 'params'),
  asyncHandler(invitationController.rejectInvitation),
);

invitationByIdRouter.delete(
  '/:invitationId',
  authGuard,
  validateRequest(invitationIdParamSchema, 'params'),
  asyncHandler(invitationController.withdrawInvitation),
);
