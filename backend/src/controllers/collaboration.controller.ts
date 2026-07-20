import type { Request, Response } from 'express';
import { collaborationService } from '@services/collaboration.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type {
  CreateCollaborationDto,
  ListPublicCollaborationsQueryDto,
  UpdateCollaborationDto,
} from '@validators/collaboration.dto';

function filesFromFields(req: Request): { moodBoard?: Express.Multer.File; referenceImages: Express.Multer.File[] } {
  const files = req.files as Record<string, Express.Multer.File[]> | undefined;
  return {
    moodBoard: files?.moodBoard?.[0],
    referenceImages: files?.referenceImages ?? [],
  };
}

export async function createCollaboration(req: Request, res: Response): Promise<void> {
  const ownerId = requireUserId(req);
  const dto = req.validated?.body as CreateCollaborationDto;
  const { moodBoard, referenceImages } = filesFromFields(req);
  const collaboration = await collaborationService.createCollaboration(ownerId, dto, moodBoard, referenceImages);
  ApiResponse.created(res, collaboration, 'Collaboration created');
}

export async function getCollaboration(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const collaboration = await collaborationService.getCollaboration(id, req.user?.id);
  ApiResponse.ok(res, collaboration);
}

export async function listMyCollaborations(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as { page?: number; limit?: number };
  const result = await collaborationService.listMyCollaborations(userId, query);
  ApiResponse.ok(res, result);
}

export async function listPublicCollaborations(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as ListPublicCollaborationsQueryDto;
  const result = await collaborationService.listPublicCollaborations(query, query);
  ApiResponse.ok(res, result);
}

export async function updateCollaboration(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const dto = req.validated?.body as UpdateCollaborationDto;
  const collaboration = await collaborationService.updateCollaboration(userId, id, dto);
  ApiResponse.ok(res, collaboration, 'Collaboration updated');
}

export async function deleteCollaboration(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await collaborationService.deleteCollaboration(userId, id);
  ApiResponse.noContent(res);
}

export async function completeCollaboration(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const collaboration = await collaborationService.completeCollaboration(userId, id);
  ApiResponse.ok(res, collaboration, 'Collaboration marked as completed');
}

export async function archiveCollaboration(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const collaboration = await collaborationService.archiveCollaboration(userId, id);
  ApiResponse.ok(res, collaboration, 'Collaboration archived');
}

export async function leaveCollaboration(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await collaborationService.leaveCollaboration(userId, id);
  ApiResponse.noContent(res);
}

export async function listMembers(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const members = await collaborationService.listMembers(id, req.user?.id);
  ApiResponse.ok(res, members);
}

export async function removeMember(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id, memberId } = req.validated?.params as { id: string; memberId: string };
  await collaborationService.removeMember(userId, id, memberId);
  ApiResponse.noContent(res);
}
