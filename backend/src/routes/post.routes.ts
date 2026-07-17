import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { optionalAuth } from '@middleware/optionalAuth';
import { permissionGuard } from '@middleware/permissionGuard';
import { uploadPortfolioMedia } from '@middleware/upload';
import { postCreateRateLimiter, engagementRateLimiter } from '@middleware/rateLimiter';
import {
  createPostSchema,
  feedQuerySchema,
  postIdParamSchema,
  searchPostsQuerySchema,
  updatePostSchema,
} from '@validators/post.dto';
import { createCommentSchema, commentFeedQuerySchema, targetIdParamSchema } from '@validators/interaction.dto';
import * as postController from '@controllers/post.controller';
import {
  createCreateCommentHandler,
  createListCommentsHandler,
  createToggleBookmarkHandler,
  createToggleLikeHandler,
} from '@controllers/interaction.controller';

const router = Router();

const togglePostLike = createToggleLikeHandler('post');
const togglePostBookmark = createToggleBookmarkHandler('post');
const createPostComment = createCreateCommentHandler('post');
const listPostComments = createListCommentsHandler('post');

router.post(
  '/',
  authGuard,
  permissionGuard('post:create'),
  postCreateRateLimiter,
  uploadPortfolioMedia,
  validateRequest(createPostSchema, 'body'),
  asyncHandler(postController.createPost),
);

// Literal, single-segment paths must be registered before the /:id catch-all.
router.get(
  '/me',
  authGuard,
  validateRequest(feedQuerySchema, 'query'),
  asyncHandler(postController.listMyPosts),
);

router.get(
  '/search',
  optionalAuth,
  validateRequest(searchPostsQuerySchema, 'query'),
  asyncHandler(postController.searchPosts),
);

router.get(
  '/feed/latest',
  optionalAuth,
  validateRequest(feedQuerySchema, 'query'),
  asyncHandler(postController.getLatestFeed),
);

router.get(
  '/feed/following',
  authGuard,
  validateRequest(feedQuerySchema, 'query'),
  asyncHandler(postController.getFollowingFeed),
);

router.get(
  '/feed/trending',
  optionalAuth,
  validateRequest(feedQuerySchema, 'query'),
  asyncHandler(postController.getTrendingFeed),
);

router.get(
  '/feed/recommended',
  authGuard,
  validateRequest(feedQuerySchema, 'query'),
  asyncHandler(postController.getRecommendedFeed),
);

router.get(
  '/feed/editors-picks',
  optionalAuth,
  validateRequest(feedQuerySchema, 'query'),
  asyncHandler(postController.getEditorsPicksFeed),
);

router.get('/hashtags/trending', asyncHandler(postController.getTrendingHashtags));

router.get(
  '/:id',
  validateRequest(postIdParamSchema, 'params'),
  optionalAuth,
  asyncHandler(postController.getPost),
);

router.patch(
  '/:id',
  authGuard,
  validateRequest(postIdParamSchema, 'params'),
  validateRequest(updatePostSchema, 'body'),
  asyncHandler(postController.updatePost),
);

router.delete(
  '/:id',
  authGuard,
  validateRequest(postIdParamSchema, 'params'),
  asyncHandler(postController.deletePost),
);

router.post(
  '/:id/publish',
  authGuard,
  validateRequest(postIdParamSchema, 'params'),
  asyncHandler(postController.publishPost),
);

router.post(
  '/:id/share',
  authGuard,
  validateRequest(postIdParamSchema, 'params'),
  asyncHandler(postController.sharePost),
);

router.post(
  '/:id/like',
  authGuard,
  engagementRateLimiter,
  validateRequest(targetIdParamSchema, 'params'),
  asyncHandler(togglePostLike),
);

router.post(
  '/:id/bookmark',
  authGuard,
  engagementRateLimiter,
  validateRequest(targetIdParamSchema, 'params'),
  asyncHandler(togglePostBookmark),
);

router.get(
  '/:id/comments',
  validateRequest(targetIdParamSchema, 'params'),
  validateRequest(commentFeedQuerySchema, 'query'),
  asyncHandler(listPostComments),
);

router.post(
  '/:id/comments',
  authGuard,
  engagementRateLimiter,
  validateRequest(targetIdParamSchema, 'params'),
  validateRequest(createCommentSchema, 'body'),
  asyncHandler(createPostComment),
);

export default router;
