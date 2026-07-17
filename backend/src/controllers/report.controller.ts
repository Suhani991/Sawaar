import type { Request, Response } from 'express';
import { reportService } from '@services/report.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type { CreateReportDto } from '@validators/report.dto';

export async function createReport(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const dto = req.validated?.body as CreateReportDto;
  const report = await reportService.createReport(userId, dto);
  ApiResponse.created(res, report, 'Report submitted');
}
