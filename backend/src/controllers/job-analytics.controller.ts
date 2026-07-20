import type { Request, Response } from 'express';
import { jobAnalyticsService } from '@services/job-analytics.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';

export async function getJobAnalytics(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id: jobId } = req.validated?.params as { id: string };
  const analytics = await jobAnalyticsService.getAnalytics(recruiterId, jobId);
  ApiResponse.ok(res, analytics);
}

export async function getOverallAnalytics(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const analytics = await jobAnalyticsService.getAnalytics(recruiterId);
  ApiResponse.ok(res, analytics);
}
