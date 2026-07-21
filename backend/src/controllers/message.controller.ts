import type { Request, Response } from 'express';
import { messageService } from '@services/message.service';
import { readReceiptService } from '@services/read-receipt.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import { ApiError } from '@utils/ApiError';
import type {
  AttachmentMessageBodyDto,
  EditMessageDto,
  ForwardMessageDto,
  MarkReadDto,
  ReactionDto,
  SendMessageDto,
} from '@validators/message.dto';

export async function sendMessage(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id: conversationId } = req.validated?.params as { id: string };
  const dto = req.validated?.body as SendMessageDto;
  const message = await messageService.sendMessage(userId, conversationId, dto);
  ApiResponse.created(res, message, 'Message sent');
}

export async function sendAttachmentMessage(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id: conversationId } = req.validated?.params as { id: string };
  const body = req.validated?.body as AttachmentMessageBodyDto;
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) {
    throw ApiError.badRequest('At least one file is required');
  }
  const message = await messageService.sendAttachmentMessage(userId, conversationId, files, body);
  ApiResponse.created(res, message, 'Message sent');
}

export async function listMessages(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id: conversationId } = req.validated?.params as { id: string };
  const query = req.validated?.query as { cursor?: string; limit?: number };
  const result = await messageService.listMessages(userId, conversationId, query);
  ApiResponse.ok(res, result);
}

export async function searchMessages(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const query = req.validated?.query as { q: string; cursor?: string; limit?: number };
  const result = await messageService.searchMessages(userId, query.q, query);
  ApiResponse.ok(res, result);
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id: conversationId } = req.validated?.params as { id: string };
  const { messageId } = req.validated?.body as MarkReadDto;
  await readReceiptService.markRead(userId, conversationId, messageId);
  ApiResponse.noContent(res);
}

export async function editMessage(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { messageId } = req.validated?.params as { messageId: string };
  const { text } = req.validated?.body as EditMessageDto;
  const message = await messageService.editMessage(userId, messageId, text);
  ApiResponse.ok(res, message, 'Message updated');
}

export async function deleteMessage(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { messageId } = req.validated?.params as { messageId: string };
  const message = await messageService.deleteMessage(userId, messageId);
  ApiResponse.ok(res, message, 'Message deleted');
}

export async function forwardMessage(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { messageId } = req.validated?.params as { messageId: string };
  const { conversationId } = req.validated?.body as ForwardMessageDto;
  const message = await messageService.forwardMessage(userId, messageId, conversationId);
  ApiResponse.created(res, message, 'Message forwarded');
}

export async function toggleReaction(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { messageId } = req.validated?.params as { messageId: string };
  const { emoji } = req.validated?.body as ReactionDto;
  const reactions = await messageService.toggleReaction(userId, messageId, emoji);
  ApiResponse.ok(res, reactions);
}
