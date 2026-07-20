import type { Request, Response } from 'express';
import { collaborationInvitationService } from '@services/collaboration-invitation.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type { InvitationStatus } from '@models/collaboration-invitation.model';
import type { SendInvitationDto } from '@validators/collaboration-invitation.dto';

export async function sendInvitation(req: Request, res: Response): Promise<void> {
  const inviterId = requireUserId(req);
  const { id: collaborationId } = req.validated?.params as { id: string };
  const dto = req.validated?.body as SendInvitationDto;
  const invitation = await collaborationInvitationService.sendInvitation(inviterId, collaborationId, dto);
  ApiResponse.created(res, invitation, 'Invitation sent');
}

export async function listCollaborationInvitations(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id: collaborationId } = req.validated?.params as { id: string };
  const query = req.validated?.query as { status?: InvitationStatus };
  const invitations = await collaborationInvitationService.listCollaborationInvitations(
    userId,
    collaborationId,
    query.status,
  );
  ApiResponse.ok(res, invitations);
}

export async function acceptInvitation(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { invitationId } = req.validated?.params as { invitationId: string };
  const invitation = await collaborationInvitationService.acceptInvitation(userId, invitationId);
  ApiResponse.ok(res, invitation, 'Invitation accepted');
}

export async function rejectInvitation(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { invitationId } = req.validated?.params as { invitationId: string };
  const invitation = await collaborationInvitationService.rejectInvitation(userId, invitationId);
  ApiResponse.ok(res, invitation, 'Invitation rejected');
}

export async function withdrawInvitation(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { invitationId } = req.validated?.params as { invitationId: string };
  await collaborationInvitationService.withdrawInvitation(userId, invitationId);
  ApiResponse.noContent(res);
}

export async function listMyInvitations(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as { status?: InvitationStatus; cursor?: string; limit?: number };
  const result = await collaborationInvitationService.listMyInvitations(userId, query.status, query);
  ApiResponse.ok(res, result);
}
