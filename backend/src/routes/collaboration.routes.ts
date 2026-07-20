import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { optionalAuth } from '@middleware/optionalAuth';
import { permissionGuard } from '@middleware/permissionGuard';
import { uploadCollaborationMedia } from '@middleware/upload';
import { postCreateRateLimiter, engagementRateLimiter } from '@middleware/rateLimiter';
import {
  collaborationIdParamSchema,
  createCollaborationSchema,
  listMyCollaborationsQuerySchema,
  listPublicCollaborationsQuerySchema,
  memberIdParamSchema,
  updateCollaborationSchema,
} from '@validators/collaboration.dto';
import * as collaborationController from '@controllers/collaboration.controller';
import * as recommendationController from '@controllers/collaboration-recommendation.controller';
import collaborationInvitationRoutes from '@routes/collaboration-invitation.routes';
import taskRoutes from '@routes/task.routes';

const router = Router();

router.post(
  '/',
  authGuard,
  permissionGuard('collaboration:create'),
  postCreateRateLimiter,
  uploadCollaborationMedia,
  validateRequest(createCollaborationSchema, 'body'),
  asyncHandler(collaborationController.createCollaboration),
);

router.get(
  '/',
  validateRequest(listPublicCollaborationsQuerySchema, 'query'),
  asyncHandler(collaborationController.listPublicCollaborations),
);

// Literal, single-segment paths must be registered before the /:id catch-all.
router.get(
  '/me',
  authGuard,
  validateRequest(listMyCollaborationsQuerySchema, 'query'),
  asyncHandler(collaborationController.listMyCollaborations),
);

router.get(
  '/popular',
  validateRequest(listMyCollaborationsQuerySchema, 'query'),
  asyncHandler(recommendationController.getPopularCollaborations),
);

router.get('/suggested-skills', asyncHandler(recommendationController.getSuggestedSkills));

router.get(
  '/:id',
  validateRequest(collaborationIdParamSchema, 'params'),
  optionalAuth,
  asyncHandler(collaborationController.getCollaboration),
);

router.patch(
  '/:id',
  authGuard,
  validateRequest(collaborationIdParamSchema, 'params'),
  validateRequest(updateCollaborationSchema, 'body'),
  asyncHandler(collaborationController.updateCollaboration),
);

router.delete(
  '/:id',
  authGuard,
  validateRequest(collaborationIdParamSchema, 'params'),
  asyncHandler(collaborationController.deleteCollaboration),
);

router.post(
  '/:id/complete',
  authGuard,
  validateRequest(collaborationIdParamSchema, 'params'),
  asyncHandler(collaborationController.completeCollaboration),
);

router.post(
  '/:id/archive',
  authGuard,
  validateRequest(collaborationIdParamSchema, 'params'),
  asyncHandler(collaborationController.archiveCollaboration),
);

router.post(
  '/:id/leave',
  authGuard,
  engagementRateLimiter,
  validateRequest(collaborationIdParamSchema, 'params'),
  asyncHandler(collaborationController.leaveCollaboration),
);

router.get(
  '/:id/members',
  validateRequest(collaborationIdParamSchema, 'params'),
  optionalAuth,
  asyncHandler(collaborationController.listMembers),
);

router.delete(
  '/:id/members/:memberId',
  authGuard,
  validateRequest(memberIdParamSchema, 'params'),
  asyncHandler(collaborationController.removeMember),
);

router.get(
  '/:id/recommendations',
  authGuard,
  validateRequest(collaborationIdParamSchema, 'params'),
  asyncHandler(recommendationController.getRecommendedCollaborators),
);

// Invitations, scoped under a collaboration (/collaborations/:id/invitations).
router.use('/:id/invitations', collaborationInvitationRoutes);

// Tasks (Kanban board), scoped under a collaboration (/collaborations/:id/tasks).
router.use('/:id/tasks', taskRoutes);

export default router;
