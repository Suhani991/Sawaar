import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { uploadTaskAttachments } from '@middleware/upload';
import { engagementRateLimiter, uploadRateLimiter } from '@middleware/rateLimiter';
import { collaborationIdParamSchema } from '@validators/collaboration.dto';
import {
  attachmentIdParamSchema,
  commentIdParamSchema,
  createTaskCommentSchema,
  createTaskSchema,
  taskIdParamSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from '@validators/task.dto';
import * as taskController from '@controllers/task.controller';

/** Mounted with { mergeParams: true } at /collaborations/:id — the Kanban board's create + list-all. */
const router = Router({ mergeParams: true });

router.post(
  '/',
  authGuard,
  engagementRateLimiter,
  validateRequest(collaborationIdParamSchema, 'params'),
  validateRequest(createTaskSchema, 'body'),
  asyncHandler(taskController.createTask),
);

router.get(
  '/',
  authGuard,
  validateRequest(collaborationIdParamSchema, 'params'),
  asyncHandler(taskController.listBoard),
);

export default router;

// Exported separately so routes/index.ts can mount it at /tasks — operations
// addressed by a task's own id, not nested under a collaboration.
export const taskByIdRouter = Router();

taskByIdRouter.get('/:taskId', authGuard, validateRequest(taskIdParamSchema, 'params'), asyncHandler(taskController.getTask));

taskByIdRouter.patch(
  '/:taskId',
  authGuard,
  validateRequest(taskIdParamSchema, 'params'),
  validateRequest(updateTaskSchema, 'body'),
  asyncHandler(taskController.updateTask),
);

taskByIdRouter.patch(
  '/:taskId/status',
  authGuard,
  engagementRateLimiter,
  validateRequest(taskIdParamSchema, 'params'),
  validateRequest(updateTaskStatusSchema, 'body'),
  asyncHandler(taskController.updateTaskStatus),
);

taskByIdRouter.delete(
  '/:taskId',
  authGuard,
  validateRequest(taskIdParamSchema, 'params'),
  asyncHandler(taskController.deleteTask),
);

taskByIdRouter.post(
  '/:taskId/comments',
  authGuard,
  engagementRateLimiter,
  validateRequest(taskIdParamSchema, 'params'),
  validateRequest(createTaskCommentSchema, 'body'),
  asyncHandler(taskController.addComment),
);

taskByIdRouter.get(
  '/:taskId/comments',
  authGuard,
  validateRequest(taskIdParamSchema, 'params'),
  asyncHandler(taskController.listComments),
);

taskByIdRouter.post(
  '/:taskId/attachments',
  authGuard,
  uploadRateLimiter,
  uploadTaskAttachments,
  validateRequest(taskIdParamSchema, 'params'),
  asyncHandler(taskController.addAttachments),
);

taskByIdRouter.get(
  '/:taskId/attachments',
  authGuard,
  validateRequest(taskIdParamSchema, 'params'),
  asyncHandler(taskController.listAttachments),
);

export const taskCommentByIdRouter = Router();

taskCommentByIdRouter.delete(
  '/:commentId',
  authGuard,
  validateRequest(commentIdParamSchema, 'params'),
  asyncHandler(taskController.deleteComment),
);

export const taskAttachmentByIdRouter = Router();

taskAttachmentByIdRouter.delete(
  '/:attachmentId',
  authGuard,
  validateRequest(attachmentIdParamSchema, 'params'),
  asyncHandler(taskController.deleteAttachment),
);
