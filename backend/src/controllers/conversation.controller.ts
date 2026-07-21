import type { Request, Response } from 'express';
import { conversationService } from '@services/conversation.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type { MessageAttachmentType } from '@models/message-attachment.model';
import type {
  AddMembersDto,
  CreateDirectDto,
  CreateGroupDto,
  MemberFlagsDto,
  TransferOwnershipDto,
  UpdateGroupDto,
} from '@validators/conversation.dto';

export async function createDirect(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { userId: otherUserId } = req.validated?.body as CreateDirectDto;
  const conversation = await conversationService.createDirect(userId, otherUserId);
  ApiResponse.created(res, conversation, 'Conversation ready');
}

export async function createGroup(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const dto = req.validated?.body as CreateGroupDto;
  const conversation = await conversationService.createGroup(userId, dto);
  ApiResponse.created(res, conversation, 'Group created');
}

export async function listMyConversations(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as { includeArchived?: boolean };
  const conversations = await conversationService.listMyConversations(userId, Boolean(query.includeArchived));
  ApiResponse.ok(res, conversations);
}

export async function searchConversations(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { q } = req.validated?.query as { q: string };
  const conversations = await conversationService.searchConversations(userId, q);
  ApiResponse.ok(res, conversations);
}

export async function getConversation(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const conversation = await conversationService.getConversation(userId, id);
  ApiResponse.ok(res, conversation);
}

export async function searchSharedFiles(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const query = req.validated?.query as { type?: MessageAttachmentType; limit?: number };
  const files = await conversationService.searchSharedFiles(userId, id, query.type, query.limit ?? 50);
  ApiResponse.ok(res, files);
}

export async function updateGroup(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const dto = req.validated?.body as UpdateGroupDto;
  const conversation = await conversationService.updateGroup(userId, id, dto);
  ApiResponse.ok(res, conversation, 'Group updated');
}

export async function addMembers(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const { memberIds } = req.validated?.body as AddMembersDto;
  const conversation = await conversationService.addMembers(userId, id, memberIds);
  ApiResponse.ok(res, conversation, 'Members added');
}

export async function removeMember(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id, userId: targetUserId } = req.validated?.params as { id: string; userId: string };
  const conversation = await conversationService.removeMember(userId, id, targetUserId);
  ApiResponse.ok(res, conversation, 'Member removed');
}

export async function leaveConversation(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await conversationService.leaveConversation(userId, id);
  ApiResponse.noContent(res);
}

export async function transferOwnership(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const { userId: targetUserId } = req.validated?.body as TransferOwnershipDto;
  const conversation = await conversationService.transferOwnership(userId, id, targetUserId);
  ApiResponse.ok(res, conversation, 'Ownership transferred');
}

export async function setFlags(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const flags = req.validated?.body as MemberFlagsDto;
  const conversation = await conversationService.setFlags(userId, id, flags);
  ApiResponse.ok(res, conversation);
}

export async function deleteConversation(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  await conversationService.deleteConversation(userId, id);
  ApiResponse.noContent(res);
}
