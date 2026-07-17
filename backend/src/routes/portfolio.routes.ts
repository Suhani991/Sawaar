import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { optionalAuth } from '@middleware/optionalAuth';
import { permissionGuard } from '@middleware/permissionGuard';
import { uploadPortfolioMedia, uploadSingleMedia } from '@middleware/upload';
import { uploadRateLimiter, aiRetryRateLimiter, engagementRateLimiter } from '@middleware/rateLimiter';
import {
  createProjectSchema,
  listMyProjectsQuerySchema,
  listPublicProjectsQuerySchema,
  mediaIdParamSchema,
  projectIdParamSchema,
  reorderMediaSchema,
  setThumbnailSchema,
  updateProjectSchema,
} from '@validators/portfolio.dto';
import { createCommentSchema, commentFeedQuerySchema, targetIdParamSchema } from '@validators/interaction.dto';
import * as portfolioController from '@controllers/portfolio.controller';
import * as mediaController from '@controllers/media.controller';
import * as aiAnalysisController from '@controllers/ai-analysis.controller';
import {
  createCreateCommentHandler,
  createListCommentsHandler,
  createToggleBookmarkHandler,
  createToggleLikeHandler,
} from '@controllers/interaction.controller';

const router = Router();

const toggleProjectLike = createToggleLikeHandler('portfolioProject');
const toggleProjectBookmark = createToggleBookmarkHandler('portfolioProject');
const createProjectComment = createCreateCommentHandler('portfolioProject');
const listProjectComments = createListCommentsHandler('portfolioProject');

router.post(
  '/',
  authGuard,
  permissionGuard('portfolio:create'),
  validateRequest(createProjectSchema, 'body'),
  asyncHandler(portfolioController.createProject),
);

router.get(
  '/',
  validateRequest(listPublicProjectsQuerySchema, 'query'),
  asyncHandler(portfolioController.listPublicProjects),
);

// /me must be registered before the generic /:id catch-all.
router.get(
  '/me',
  authGuard,
  validateRequest(listMyProjectsQuerySchema, 'query'),
  asyncHandler(portfolioController.listMyProjects),
);

router.get(
  '/:id',
  validateRequest(projectIdParamSchema, 'params'),
  optionalAuth,
  asyncHandler(portfolioController.getProject),
);

router.patch(
  '/:id',
  authGuard,
  validateRequest(projectIdParamSchema, 'params'),
  validateRequest(updateProjectSchema, 'body'),
  asyncHandler(portfolioController.updateProject),
);

router.delete(
  '/:id',
  authGuard,
  validateRequest(projectIdParamSchema, 'params'),
  asyncHandler(portfolioController.deleteProject),
);

router.patch(
  '/:id/thumbnail',
  authGuard,
  validateRequest(projectIdParamSchema, 'params'),
  validateRequest(setThumbnailSchema, 'body'),
  asyncHandler(portfolioController.setThumbnail),
);

router.post(
  '/:id/media',
  authGuard,
  permissionGuard('portfolio:edit:own'),
  uploadRateLimiter,
  validateRequest(projectIdParamSchema, 'params'),
  uploadPortfolioMedia,
  asyncHandler(mediaController.uploadMedia),
);

router.patch(
  '/:id/media/reorder',
  authGuard,
  validateRequest(projectIdParamSchema, 'params'),
  validateRequest(reorderMediaSchema, 'body'),
  asyncHandler(portfolioController.reorderMedia),
);

router.post(
  '/:id/like',
  authGuard,
  engagementRateLimiter,
  validateRequest(targetIdParamSchema, 'params'),
  asyncHandler(toggleProjectLike),
);

router.post(
  '/:id/bookmark',
  authGuard,
  engagementRateLimiter,
  validateRequest(targetIdParamSchema, 'params'),
  asyncHandler(toggleProjectBookmark),
);

router.get(
  '/:id/comments',
  validateRequest(targetIdParamSchema, 'params'),
  validateRequest(commentFeedQuerySchema, 'query'),
  asyncHandler(listProjectComments),
);

router.post(
  '/:id/comments',
  authGuard,
  engagementRateLimiter,
  validateRequest(targetIdParamSchema, 'params'),
  validateRequest(createCommentSchema, 'body'),
  asyncHandler(createProjectComment),
);

export default router;

// Exported separately so routes/index.ts can mount it at /portfolio-media —
// a distinct resource path from /portfolio-projects.
export const mediaByIdRouter = Router();

mediaByIdRouter.put(
  '/:mediaId',
  authGuard,
  uploadRateLimiter,
  validateRequest(mediaIdParamSchema, 'params'),
  uploadSingleMedia,
  asyncHandler(mediaController.replaceMedia),
);

mediaByIdRouter.delete(
  '/:mediaId',
  authGuard,
  validateRequest(mediaIdParamSchema, 'params'),
  asyncHandler(mediaController.deleteMedia),
);

// StyleSense AI analysis for a single media item — see docs/BACKEND_SPEC.md § 10.2.
mediaByIdRouter.get(
  '/:mediaId/analysis',
  optionalAuth,
  validateRequest(mediaIdParamSchema, 'params'),
  asyncHandler(aiAnalysisController.getAnalysis),
);

mediaByIdRouter.post(
  '/:mediaId/analysis/retry',
  authGuard,
  aiRetryRateLimiter,
  validateRequest(mediaIdParamSchema, 'params'),
  asyncHandler(aiAnalysisController.retryAnalysis),
);
