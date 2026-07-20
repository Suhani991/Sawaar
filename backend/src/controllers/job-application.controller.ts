import type { Request, Response } from 'express';
import { jobApplicationService } from '@services/job-application.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type { ApplicationStatus } from '@models/job-application.model';
import type { CreateApplicationDto, UpdateApplicationStatusDto } from '@validators/job-application.dto';

export async function apply(req: Request, res: Response): Promise<void> {
  const designerId = requireUserId(req);
  const { id: jobId } = req.validated?.params as { id: string };
  const dto = req.validated?.body as CreateApplicationDto;
  const resumeFile = req.file as Express.Multer.File | undefined;
  const application = await jobApplicationService.apply(designerId, jobId, dto, resumeFile);
  ApiResponse.created(res, application, 'Application submitted');
}

export async function withdraw(req: Request, res: Response): Promise<void> {
  const designerId = requireUserId(req);
  const { applicationId } = req.validated?.params as { applicationId: string };
  await jobApplicationService.withdraw(designerId, applicationId);
  ApiResponse.noContent(res);
}

export async function listMyApplications(req: Request, res: Response): Promise<void> {
  const designerId = requireUserId(req);
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await jobApplicationService.listMyApplications(designerId, query);
  ApiResponse.ok(res, result);
}

export async function listApplicants(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id: jobId } = req.validated?.params as { id: string };
  const query = req.validated?.query as { status?: ApplicationStatus; cursor?: string; limit?: number };
  const result = await jobApplicationService.listApplicants(recruiterId, jobId, query.status, query);
  ApiResponse.ok(res, result);
}

export async function getApplication(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { applicationId } = req.validated?.params as { applicationId: string };
  const application = await jobApplicationService.getApplication(userId, applicationId);
  ApiResponse.ok(res, application);
}

export async function updateApplicationStatus(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { applicationId } = req.validated?.params as { applicationId: string };
  const dto = req.validated?.body as UpdateApplicationStatusDto;
  const application = await jobApplicationService.updateStatus(recruiterId, applicationId, dto);
  ApiResponse.ok(res, application, 'Application updated');
}
