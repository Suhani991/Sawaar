import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse, CursorPaginatedResult, PaginatedResult } from '@sawaar/shared';
import type { PublicProfile } from '@/types/profile.types';
import type { PortfolioProject } from '@/types/portfolio.types';
import type { Job } from '@/types/job.types';
import type { Post } from '@/types/feed.types';
import type { Collaboration } from '@/types/collaboration.types';
import type {
  AutocompleteSuggestion,
  CollaborationSearchFilters,
  DesignerSearchFilters,
  GlobalSearchResult,
  JobSearchFilters,
  PortfolioSearchFilters,
  RecommendedJob,
  SavedSearch,
  SearchCategory,
  SearchHistoryEntry,
} from '@/types/search.types';

interface CursorQuery {
  cursor?: string;
  limit?: number;
}

export const searchApi = {
  async globalSearch(q: string): Promise<GlobalSearchResult> {
    const { data } = await axiosClient.get<ApiSuccessResponse<GlobalSearchResult>>('/search', { params: { q } });
    return data.data;
  },

  async searchDesigners(
    filters: DesignerSearchFilters & CursorQuery,
  ): Promise<CursorPaginatedResult<PublicProfile>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<PublicProfile>>>(
      '/search/designers',
      { params: filters },
    );
    return data.data;
  },

  async searchPortfolios(
    filters: PortfolioSearchFilters & CursorQuery,
  ): Promise<CursorPaginatedResult<PortfolioProject>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<PortfolioProject>>>(
      '/search/portfolios',
      { params: filters },
    );
    return data.data;
  },

  async searchJobs(filters: JobSearchFilters & { page?: number; limit?: number }): Promise<PaginatedResult<Job>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<Job>>>('/search/jobs', {
      params: filters,
    });
    return data.data;
  },

  async searchCollaborations(
    filters: CollaborationSearchFilters & { page?: number; limit?: number },
  ): Promise<PaginatedResult<Collaboration>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PaginatedResult<Collaboration>>>(
      '/search/collaborations',
      { params: filters },
    );
    return data.data;
  },

  async searchPosts(q: string, query: CursorQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>('/search/posts', {
      params: { q, ...query },
    });
    return data.data;
  },

  async autocomplete(q: string, limit?: number): Promise<AutocompleteSuggestion[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<AutocompleteSuggestion[]>>('/search/autocomplete', {
      params: { q, limit },
    });
    return data.data;
  },

  async getPopularSearches(category?: SearchCategory, limit?: number): Promise<AutocompleteSuggestion[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Array<{ query: string; count: number }>>>(
      '/search/popular',
      { params: { category, limit } },
    );
    return data.data.map((row) => ({ text: row.query, count: row.count }));
  },

  async getTrendingKeywords(category?: SearchCategory, limit?: number): Promise<AutocompleteSuggestion[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Array<{ query: string; count: number }>>>(
      '/search/trending-keywords',
      { params: { category, limit } },
    );
    return data.data.map((row) => ({ text: row.query, count: row.count }));
  },

  async getSuggestedFilters(category: SearchCategory): Promise<Record<string, string[]>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Record<string, string[]>>>('/search/suggested-filters', {
      params: { category },
    });
    return data.data;
  },

  async getRecommendedDesigners(limit?: number): Promise<PublicProfile[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PublicProfile[]>>('/search/discovery/designers', {
      params: { limit },
    });
    return data.data;
  },

  async getRecommendedJobs(limit?: number): Promise<RecommendedJob[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<RecommendedJob[]>>('/search/discovery/jobs', {
      params: { limit },
    });
    return data.data;
  },

  async getRecommendedCollaborations(limit?: number): Promise<Collaboration[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<Collaboration[]>>('/search/discovery/collaborations', {
      params: { limit },
    });
    return data.data;
  },

  async getTrendingPortfolios(limit?: number): Promise<PortfolioProject[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<PortfolioProject[]>>(
      '/search/discovery/trending-portfolios',
      { params: { limit } },
    );
    return data.data;
  },

  async getTrendingPosts(query: CursorQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>(
      '/search/discovery/trending-posts',
      { params: query },
    );
    return data.data;
  },

  async getEditorsPicks(query: CursorQuery = {}): Promise<CursorPaginatedResult<Post>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<Post>>>(
      '/search/discovery/editors-picks',
      { params: query },
    );
    return data.data;
  },

  async getRecentSearches(query: CursorQuery = {}): Promise<CursorPaginatedResult<SearchHistoryEntry>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<SearchHistoryEntry>>>(
      '/search/history/searches',
      { params: query },
    );
    return data.data;
  },

  async getRecentlyViewed(query: CursorQuery = {}): Promise<CursorPaginatedResult<SearchHistoryEntry>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<SearchHistoryEntry>>>(
      '/search/history/viewed',
      { params: query },
    );
    return data.data;
  },

  async recordView(entityType: string, entityId: string): Promise<void> {
    await axiosClient.post('/search/history/view', { entityType, entityId });
  },

  async deleteHistoryEntry(id: string): Promise<void> {
    await axiosClient.delete(`/search/history/${id}`);
  },

  async clearHistory(): Promise<void> {
    await axiosClient.delete('/search/history');
  },

  async saveSearch(payload: {
    name?: string;
    category: SearchCategory;
    query?: string;
    filters?: Record<string, unknown>;
  }): Promise<SavedSearch> {
    const { data } = await axiosClient.post<ApiSuccessResponse<SavedSearch>>('/search/saved', payload);
    return data.data;
  },

  async listSavedSearches(query: CursorQuery = {}): Promise<CursorPaginatedResult<SavedSearch>> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CursorPaginatedResult<SavedSearch>>>('/search/saved', {
      params: query,
    });
    return data.data;
  },

  async deleteSavedSearch(id: string): Promise<void> {
    await axiosClient.delete(`/search/saved/${id}`);
  },
};
