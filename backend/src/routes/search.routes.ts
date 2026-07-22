import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { optionalAuth } from '@middleware/optionalAuth';
import { searchRateLimiter } from '@middleware/rateLimiter';
import {
  autocompleteQuerySchema,
  createSavedSearchSchema,
  discoveryLimitQuerySchema,
  globalSearchQuerySchema,
  historyIdParamSchema,
  historyQuerySchema,
  keywordsQuerySchema,
  recordViewSchema,
  savedSearchIdParamSchema,
  searchCollaborationsQuerySchema,
  searchDesignersQuerySchema,
  searchJobsQuerySchema,
  searchPortfoliosQuerySchema,
  searchPostsQuerySchema,
  suggestedFiltersQuerySchema,
} from '@validators/search.dto';
import * as searchController from '@controllers/search.controller';

const router = Router();

router.use(searchRateLimiter);

// ---- Global + per-entity search ----
router.get('/', optionalAuth, validateRequest(globalSearchQuerySchema, 'query'), asyncHandler(searchController.globalSearch));
router.get(
  '/designers',
  optionalAuth,
  validateRequest(searchDesignersQuerySchema, 'query'),
  asyncHandler(searchController.searchDesigners),
);
router.get(
  '/portfolios',
  optionalAuth,
  validateRequest(searchPortfoliosQuerySchema, 'query'),
  asyncHandler(searchController.searchPortfolios),
);
router.get(
  '/jobs',
  optionalAuth,
  validateRequest(searchJobsQuerySchema, 'query'),
  asyncHandler(searchController.searchJobs),
);
router.get(
  '/collaborations',
  optionalAuth,
  validateRequest(searchCollaborationsQuerySchema, 'query'),
  asyncHandler(searchController.searchCollaborations),
);
router.get(
  '/posts',
  optionalAuth,
  validateRequest(searchPostsQuerySchema, 'query'),
  asyncHandler(searchController.searchPosts),
);

// ---- Suggestions ----
router.get(
  '/autocomplete',
  validateRequest(autocompleteQuerySchema, 'query'),
  asyncHandler(searchController.autocomplete),
);
router.get(
  '/popular',
  validateRequest(keywordsQuerySchema, 'query'),
  asyncHandler(searchController.getPopularSearches),
);
router.get(
  '/trending-keywords',
  validateRequest(keywordsQuerySchema, 'query'),
  asyncHandler(searchController.getTrendingKeywords),
);
router.get(
  '/suggested-filters',
  validateRequest(suggestedFiltersQuerySchema, 'query'),
  asyncHandler(searchController.getSuggestedFilters),
);

// ---- Discovery ----
router.get(
  '/discovery/designers',
  authGuard,
  validateRequest(discoveryLimitQuerySchema, 'query'),
  asyncHandler(searchController.getRecommendedDesigners),
);
router.get(
  '/discovery/jobs',
  authGuard,
  validateRequest(discoveryLimitQuerySchema, 'query'),
  asyncHandler(searchController.getRecommendedJobs),
);
router.get(
  '/discovery/collaborations',
  authGuard,
  validateRequest(discoveryLimitQuerySchema, 'query'),
  asyncHandler(searchController.getRecommendedCollaborations),
);
router.get(
  '/discovery/trending-portfolios',
  validateRequest(discoveryLimitQuerySchema, 'query'),
  asyncHandler(searchController.getTrendingPortfolios),
);
router.get(
  '/discovery/trending-posts',
  optionalAuth,
  validateRequest(historyQuerySchema, 'query'),
  asyncHandler(searchController.getTrendingPosts),
);
router.get(
  '/discovery/editors-picks',
  optionalAuth,
  validateRequest(historyQuerySchema, 'query'),
  asyncHandler(searchController.getEditorsPicks),
);

// ---- History (recent searches / recently viewed) ----
router.get('/history/searches', authGuard, validateRequest(historyQuerySchema, 'query'), asyncHandler(searchController.getRecentSearches));
router.get(
  '/history/viewed',
  authGuard,
  validateRequest(historyQuerySchema, 'query'),
  asyncHandler(searchController.getRecentlyViewed),
);
router.post('/history/view', authGuard, validateRequest(recordViewSchema, 'body'), asyncHandler(searchController.recordView));
router.delete(
  '/history/:id',
  authGuard,
  validateRequest(historyIdParamSchema, 'params'),
  asyncHandler(searchController.deleteHistoryEntry),
);
router.delete('/history', authGuard, asyncHandler(searchController.clearHistory));

// ---- Saved searches ----
router.post('/saved', authGuard, validateRequest(createSavedSearchSchema, 'body'), asyncHandler(searchController.saveSearch));
router.get('/saved', authGuard, validateRequest(historyQuerySchema, 'query'), asyncHandler(searchController.listSavedSearches));
router.delete(
  '/saved/:id',
  authGuard,
  validateRequest(savedSearchIdParamSchema, 'params'),
  asyncHandler(searchController.deleteSavedSearch),
);

export default router;
