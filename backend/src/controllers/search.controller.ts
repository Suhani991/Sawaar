import type { Request, Response } from 'express';
import { searchService } from '@services/search.service';
import { discoveryService } from '@services/search/discovery.service';
import { autocompleteService } from '@services/search/autocomplete.service';
import { searchAnalyticsService } from '@services/search/search-analytics.service';
import { searchHistoryService } from '@services/search/search-history.service';
import { savedSearchService } from '@services/search/saved-search.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type {
  AutocompleteQueryDto,
  CreateSavedSearchDto,
  DiscoveryLimitQueryDto,
  HistoryQueryDto,
  KeywordsQueryDto,
  RecordViewDto,
  SearchCollaborationsQueryDto,
  SearchDesignersQueryDto,
  SearchJobsQueryDto,
  SearchPortfoliosQueryDto,
  SearchPostsQueryDto,
  SuggestedFiltersQueryDto,
} from '@validators/search.dto';

function optionalUserId(req: Request): string | undefined {
  return req.user?.id;
}

export async function globalSearch(req: Request, res: Response): Promise<void> {
  const { q } = req.validated?.query as { q: string };
  const result = await searchService.globalSearch(optionalUserId(req), q, optionalUserId(req));
  ApiResponse.ok(res, result);
}

export async function searchDesigners(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as SearchDesignersQueryDto;
  const result = await searchService.searchDesigners(optionalUserId(req), query);
  ApiResponse.ok(res, result);
}

export async function searchPortfolios(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as SearchPortfoliosQueryDto;
  const result = await searchService.searchPortfolios(optionalUserId(req), query);
  ApiResponse.ok(res, result);
}

export async function searchJobs(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as SearchJobsQueryDto;
  const result = await searchService.searchJobs(optionalUserId(req), query, query);
  ApiResponse.ok(res, result);
}

export async function searchCollaborations(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as SearchCollaborationsQueryDto;
  const result = await searchService.searchCollaborations(optionalUserId(req), query, query);
  ApiResponse.ok(res, result);
}

export async function searchPosts(req: Request, res: Response): Promise<void> {
  const { q, ...query } = req.validated?.query as SearchPostsQueryDto;
  const result = await searchService.searchPosts(optionalUserId(req), q, query, optionalUserId(req));
  ApiResponse.ok(res, result);
}

export async function autocomplete(req: Request, res: Response): Promise<void> {
  const { q, limit } = req.validated?.query as AutocompleteQueryDto;
  const suggestions = await autocompleteService.suggest(q, limit);
  ApiResponse.ok(res, suggestions);
}

export async function getPopularSearches(req: Request, res: Response): Promise<void> {
  const { category, limit } = req.validated?.query as KeywordsQueryDto;
  const keywords = await searchAnalyticsService.getPopular(category === 'all' ? undefined : category, limit ?? 10);
  ApiResponse.ok(res, keywords);
}

export async function getTrendingKeywords(req: Request, res: Response): Promise<void> {
  const { category, limit } = req.validated?.query as KeywordsQueryDto;
  const keywords = await searchAnalyticsService.getTrending(category === 'all' ? undefined : category, limit ?? 10);
  ApiResponse.ok(res, keywords);
}

export async function getSuggestedFilters(req: Request, res: Response): Promise<void> {
  const { category } = req.validated?.query as SuggestedFiltersQueryDto;
  const filters = autocompleteService.suggestedFilters(category);
  ApiResponse.ok(res, filters);
}

export async function getRecentSearches(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as HistoryQueryDto;
  const result = await searchHistoryService.listRecentSearches(userId, query);
  ApiResponse.ok(res, result);
}

export async function getRecentlyViewed(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as HistoryQueryDto;
  const result = await searchHistoryService.listRecentlyViewed(userId, query);
  ApiResponse.ok(res, result);
}

export async function recordView(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { entityType, entityId } = req.validated?.body as RecordViewDto;
  searchHistoryService.recordView(userId, entityType, entityId);
  ApiResponse.noContent(res);
}

export async function deleteHistoryEntry(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await searchHistoryService.deleteEntry(userId, id);
  ApiResponse.noContent(res);
}

export async function clearHistory(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const modified = await searchHistoryService.clearHistory(userId);
  ApiResponse.ok(res, { cleared: modified });
}

export async function saveSearch(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const dto = req.validated?.body as CreateSavedSearchDto;
  const saved = await savedSearchService.save(userId, dto);
  ApiResponse.created(res, saved, 'Search saved');
}

export async function listSavedSearches(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as HistoryQueryDto;
  const result = await savedSearchService.list(userId, query);
  ApiResponse.ok(res, result);
}

export async function deleteSavedSearch(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await savedSearchService.delete(userId, id);
  ApiResponse.noContent(res);
}

export async function getRecommendedDesigners(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { limit } = req.validated?.query as DiscoveryLimitQueryDto;
  const items = await discoveryService.recommendedDesigners(userId, limit);
  ApiResponse.ok(res, items);
}

export async function getRecommendedJobs(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { limit } = req.validated?.query as DiscoveryLimitQueryDto;
  const items = await discoveryService.recommendedJobs(userId, limit);
  ApiResponse.ok(res, items);
}

export async function getRecommendedCollaborations(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { limit } = req.validated?.query as DiscoveryLimitQueryDto;
  const items = await discoveryService.recommendedCollaborations(userId, limit);
  ApiResponse.ok(res, items);
}

export async function getTrendingPortfolios(req: Request, res: Response): Promise<void> {
  const { limit } = req.validated?.query as DiscoveryLimitQueryDto;
  const items = await discoveryService.trendingPortfolios(limit);
  ApiResponse.ok(res, items);
}

export async function getTrendingPosts(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await discoveryService.trendingPosts(query, optionalUserId(req));
  ApiResponse.ok(res, result);
}

export async function getEditorsPicks(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await discoveryService.editorsPicks(query, optionalUserId(req));
  ApiResponse.ok(res, result);
}
