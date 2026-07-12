import type { Request, Response } from 'express';
import { portfolioProjectService } from '@services/portfolio-project.service';
import { portfolioMediaService } from '@services/portfolio-media.service';
import { ApiResponse } from '@utils/ApiResponse';
import { ApiError } from '@utils/ApiError';
import type {
  CreateProjectDto,
  ListPublicProjectsQueryDto,
  ReorderMediaDto,
  SetThumbnailDto,
  UpdateProjectDto,
} from '@validators/portfolio.dto';

function requireUserId(req: Request): string {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export async function createProject(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const dto = req.validated?.body as CreateProjectDto;
  const project = await portfolioProjectService.createProject(userId, dto);
  ApiResponse.created(res, project, 'Portfolio project created');
}

export async function getProject(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const result = await portfolioProjectService.getProject(id, req.user?.id);
  ApiResponse.ok(res, result);
}

export async function listMyProjects(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as { page?: number; limit?: number };
  const result = await portfolioProjectService.listMyProjects(userId, query);
  ApiResponse.ok(res, result);
}

export async function listPublicProjects(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as ListPublicProjectsQueryDto;
  const result = await portfolioProjectService.listPublicProjects(query, query);
  ApiResponse.ok(res, result);
}

export async function updateProject(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const dto = req.validated?.body as UpdateProjectDto;
  const project = await portfolioProjectService.updateProject(userId, id, dto);
  ApiResponse.ok(res, project, 'Portfolio project updated');
}

export async function deleteProject(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await portfolioProjectService.deleteProject(userId, id);
  ApiResponse.noContent(res);
}

export async function setThumbnail(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const { mediaId } = req.validated?.body as SetThumbnailDto;
  const project = await portfolioProjectService.setThumbnail(userId, id, mediaId);
  ApiResponse.ok(res, project, 'Thumbnail updated');
}

export async function reorderMedia(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const { mediaIds } = req.validated?.body as ReorderMediaDto;
  const media = await portfolioMediaService.reorderMedia(userId, id, mediaIds);
  ApiResponse.ok(res, media, 'Media order updated');
}
