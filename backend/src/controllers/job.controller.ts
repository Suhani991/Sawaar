import type { Request, Response } from 'express';
import { jobService } from '@services/job.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type { CreateJobDto, ListPublicJobsQueryDto, UpdateJobDto } from '@validators/job.dto';

export async function createJob(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const dto = req.validated?.body as CreateJobDto;
  const job = await jobService.createJob(recruiterId, dto);
  ApiResponse.created(res, job, 'Job posted');
}

export async function getJob(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const job = await jobService.getJob(id, req.user?.id);
  ApiResponse.ok(res, job);
}

export async function listMyJobs(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const query = req.validated?.query as { page?: number; limit?: number };
  const result = await jobService.listMyJobs(recruiterId, query);
  ApiResponse.ok(res, result);
}

export async function listPublicJobs(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as ListPublicJobsQueryDto;
  const result = await jobService.listPublicJobs(query, query);
  ApiResponse.ok(res, result);
}

export async function updateJob(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const dto = req.validated?.body as UpdateJobDto;
  const job = await jobService.updateJob(recruiterId, id, dto);
  ApiResponse.ok(res, job, 'Job updated');
}

export async function deleteJob(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await jobService.deleteJob(recruiterId, id);
  ApiResponse.noContent(res);
}

export async function publishJob(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const job = await jobService.publishJob(recruiterId, id);
  ApiResponse.ok(res, job, 'Job published');
}

export async function unpublishJob(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const job = await jobService.unpublishJob(recruiterId, id);
  ApiResponse.ok(res, job, 'Job unpublished');
}

export async function archiveJob(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const job = await jobService.archiveJob(recruiterId, id);
  ApiResponse.ok(res, job, 'Job archived');
}

export async function duplicateJob(req: Request, res: Response): Promise<void> {
  const recruiterId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const job = await jobService.duplicateJob(recruiterId, id);
  ApiResponse.created(res, job, 'Job duplicated');
}
