import type { Request, Response } from 'express';
import { trendPulseService } from '@services/trendpulse.service';
import { trendDatasetService } from '@services/trend-dataset.service';
import { ApiResponse } from '@utils/ApiResponse';
import { ApiError } from '@utils/ApiError';

function requireUserId(req: Request): string {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export async function analyzePortfolio(req: Request, res: Response): Promise<void> {
  const ownerId = requireUserId(req);
  const result = await trendPulseService.analyzePortfolio(ownerId, false);
  ApiResponse.ok(
    res,
    result,
    result.skipped ? 'Trend analysis is already up to date' : 'Portfolio analyzed',
  );
}

export async function refreshAnalysis(req: Request, res: Response): Promise<void> {
  const ownerId = requireUserId(req);
  const result = await trendPulseService.analyzePortfolio(ownerId, true);
  ApiResponse.ok(res, result, 'Trend analysis refreshed');
}

export async function getTrendReport(req: Request, res: Response): Promise<void> {
  const ownerId = requireUserId(req);
  const report = await trendPulseService.getReport(ownerId);
  ApiResponse.ok(res, report);
}

export async function getTrendHistory(req: Request, res: Response): Promise<void> {
  const ownerId = requireUserId(req);
  const history = await trendPulseService.getHistory(ownerId);
  ApiResponse.ok(res, history);
}

export async function getLatestTrends(_req: Request, res: Response): Promise<void> {
  const trends = await trendDatasetService.getLatestTrends();
  ApiResponse.ok(res, trends);
}
