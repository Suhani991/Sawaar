import type { Request, Response } from 'express';
import { recruiterDashboardService } from '@services/recruiter-dashboard.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';

export async function getDashboard(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const dashboard = await recruiterDashboardService.getDashboard(recruiterId);
  ApiResponse.ok(res, dashboard);
}
