import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse } from '@sawaar/shared';
import type {
  AnalyzeTrendResult,
  LatestTrends,
  TrendHistoryPoint,
  TrendReport,
} from '@/types/trend.types';

export const trendApi = {
  async analyzePortfolio(): Promise<AnalyzeTrendResult> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AnalyzeTrendResult>>(
      '/trends/analyze',
    );
    return data.data;
  },

  async refreshAnalysis(): Promise<AnalyzeTrendResult> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AnalyzeTrendResult>>(
      '/trends/refresh',
    );
    return data.data;
  },

  /** Null when the designer has never run an analysis. */
  async getReport(): Promise<TrendReport | null> {
    const { data } = await axiosClient.get<ApiSuccessResponse<TrendReport | null>>('/trends/report');
    return data.data;
  },

  async getHistory(): Promise<TrendHistoryPoint[]> {
    const { data } = await axiosClient.get<ApiSuccessResponse<TrendHistoryPoint[]>>(
      '/trends/history',
    );
    return data.data;
  },

  async getLatestTrends(): Promise<LatestTrends> {
    const { data } = await axiosClient.get<ApiSuccessResponse<LatestTrends>>('/trends/latest');
    return data.data;
  },
};
