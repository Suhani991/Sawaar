import type { Request, Response } from 'express';
import { taskService } from '@services/task.service';
import { ApiResponse } from '@utils/ApiResponse';
import { requireUserId } from '@utils/request-context';
import type { TaskStatus } from '@models/task.model';
import type { CreateTaskCommentDto, CreateTaskDto, UpdateTaskDto } from '@validators/task.dto';

export async function createTask(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id: collaborationId } = req.validated?.params as { id: string };
  const dto = req.validated?.body as CreateTaskDto;
  const task = await taskService.createTask(userId, collaborationId, dto);
  ApiResponse.created(res, task, 'Task created');
}

export async function listBoard(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { id: collaborationId } = req.validated?.params as { id: string };
  const tasks = await taskService.listBoard(userId, collaborationId);
  ApiResponse.ok(res, tasks);
}

export async function getTask(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { taskId } = req.validated?.params as { taskId: string };
  const task = await taskService.getTask(userId, taskId);
  ApiResponse.ok(res, task);
}

export async function updateTask(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { taskId } = req.validated?.params as { taskId: string };
  const dto = req.validated?.body as UpdateTaskDto;
  const task = await taskService.updateTask(userId, taskId, dto);
  ApiResponse.ok(res, task, 'Task updated');
}

export async function updateTaskStatus(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { taskId } = req.validated?.params as { taskId: string };
  const { status } = req.validated?.body as { status: TaskStatus };
  const task = await taskService.updateTaskStatus(userId, taskId, status);
  ApiResponse.ok(res, task, 'Task status updated');
}

export async function deleteTask(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { taskId } = req.validated?.params as { taskId: string };
  await taskService.deleteTask(userId, taskId);
  ApiResponse.noContent(res);
}

export async function addComment(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { taskId } = req.validated?.params as { taskId: string };
  const { text } = req.validated?.body as CreateTaskCommentDto;
  const comment = await taskService.addComment(userId, taskId, text);
  ApiResponse.created(res, comment, 'Comment posted');
}

export async function listComments(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { taskId } = req.validated?.params as { taskId: string };
  const comments = await taskService.listComments(userId, taskId);
  ApiResponse.ok(res, comments);
}

export async function deleteComment(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { commentId } = req.validated?.params as { commentId: string };
  await taskService.deleteComment(userId, commentId);
  ApiResponse.noContent(res);
}

export async function addAttachments(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { taskId } = req.validated?.params as { taskId: string };
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const attachments = await taskService.addAttachments(userId, taskId, files);
  ApiResponse.created(res, attachments, 'Attachment(s) uploaded');
}

export async function listAttachments(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { taskId } = req.validated?.params as { taskId: string };
  const attachments = await taskService.listAttachments(userId, taskId);
  ApiResponse.ok(res, attachments);
}

export async function deleteAttachment(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { attachmentId } = req.validated?.params as { attachmentId: string };
  await taskService.deleteAttachment(userId, attachmentId);
  ApiResponse.noContent(res);
}
