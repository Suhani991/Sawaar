import { Types } from 'mongoose';
import type { TaskDocument, TaskPriority, TaskStatus } from '@models/task.model';
import type { TaskCommentDocument } from '@models/task-comment.model';
import type { AttachmentType, TaskAttachmentDocument } from '@models/task-attachment.model';
import type { CreateTaskInput, ITaskRepository, UpdateTaskInput } from '@interfaces/task-repository.interface';
import type { ITaskCommentRepository } from '@interfaces/task-comment-repository.interface';
import type { ITaskAttachmentRepository } from '@interfaces/task-attachment-repository.interface';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { ICollaborationMemberRepository } from '@interfaces/collaboration-member-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import { taskRepository } from '@repositories/task.repository';
import { taskCommentRepository } from '@repositories/task-comment.repository';
import { taskAttachmentRepository } from '@repositories/task-attachment.repository';
import { collaborationRepository } from '@repositories/collaboration.repository';
import { collaborationMemberRepository } from '@repositories/collaboration-member.repository';
import { cloudinaryService } from '@services/cloudinary.service';
import { assertCanManageCollaboration, requireMembership } from '@services/collaboration/permissions';
import { assertOwnership } from '@services/validation.service';
import { assertValidAttachmentFile } from '@utils/media-validation';
import { ApiError } from '@utils/ApiError';
import { env } from '@config/env';
import { emitAppEvent } from '@events/app-events';

export interface TaskDto {
  id: string;
  collaborationId: string;
  title: string;
  description: string | null;
  assignedMemberId: string | null;
  createdBy: string;
  priority: TaskPriority;
  dueDate: Date | null;
  status: TaskStatus;
  commentsCount: number;
  attachmentsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskCommentDto {
  id: string;
  taskId: string;
  authorId: string;
  text: string;
  createdAt: Date;
}

export interface TaskAttachmentDto {
  id: string;
  taskId: string;
  uploadedBy: string;
  type: AttachmentType;
  url: string;
  filename: string;
  bytes: number | null;
  createdAt: Date;
}

function toTaskDto(task: TaskDocument): TaskDto {
  return {
    id: task.id as string,
    collaborationId: task.collaborationId.toString(),
    title: task.title,
    description: task.description,
    assignedMemberId: task.assignedMemberId?.toString() ?? null,
    createdBy: task.createdBy.toString(),
    priority: task.priority,
    dueDate: task.dueDate,
    status: task.status,
    commentsCount: task.commentsCount,
    attachmentsCount: task.attachmentsCount,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

function toCommentDto(comment: TaskCommentDocument): TaskCommentDto {
  return {
    id: comment.id as string,
    taskId: comment.taskId.toString(),
    authorId: comment.authorId.toString(),
    text: comment.text,
    createdAt: comment.createdAt,
  };
}

function toAttachmentDto(attachment: TaskAttachmentDocument): TaskAttachmentDto {
  return {
    id: attachment.id as string,
    taskId: attachment.taskId.toString(),
    uploadedBy: attachment.uploadedBy.toString(),
    type: attachment.type,
    url: attachment.url,
    filename: attachment.filename,
    bytes: attachment.bytes,
    createdAt: attachment.createdAt,
  };
}

export interface CreateTaskDto {
  title: string;
  description?: string;
  assignedMemberId?: string;
  priority?: TaskPriority;
  dueDate?: Date;
  status?: TaskStatus;
}

export type UpdateTaskDto = Partial<CreateTaskDto>;

/**
 * A collaboration's Kanban board — tasks, comments, and attachments. Every
 * operation requires project membership (owner or a `CollaborationMember`
 * row); deletion additionally requires the task's creator or a manager
 * (owner/co_owner), the same two-tier pattern `CollaborationService` uses
 * for project-level mutations.
 */
export class TaskService {
  constructor(
    private readonly taskRepo: ITaskRepository = taskRepository,
    private readonly commentRepo: ITaskCommentRepository = taskCommentRepository,
    private readonly attachmentRepo: ITaskAttachmentRepository = taskAttachmentRepository,
    private readonly collaborationRepo: ICollaborationRepository = collaborationRepository,
    private readonly memberRepo: ICollaborationMemberRepository = collaborationMemberRepository,
    private readonly cloudinary: ICloudinaryService = cloudinaryService,
  ) {}

  async createTask(userId: string, collaborationId: string, dto: CreateTaskDto): Promise<TaskDto> {
    const collaboration = await this.requireCollaboration(collaborationId);
    await requireMembership(this.memberRepo, collaborationId, collaboration.ownerId.toString(), userId);

    if (dto.assignedMemberId) {
      await this.assertIsMemberUser(collaboration.ownerId.toString(), collaborationId, dto.assignedMemberId);
    }

    const input: CreateTaskInput = {
      collaborationId: collaboration._id,
      title: dto.title,
      description: dto.description,
      assignedMemberId: dto.assignedMemberId ? new Types.ObjectId(dto.assignedMemberId) : undefined,
      createdBy: new Types.ObjectId(userId),
      priority: dto.priority,
      dueDate: dto.dueDate,
      status: dto.status,
    };
    const task = await this.taskRepo.create(input);
    if (dto.assignedMemberId && dto.assignedMemberId !== userId) {
      emitAppEvent('peers.task_assigned', {
        assigneeId: dto.assignedMemberId,
        actorId: userId,
        taskId: task.id as string,
        taskTitle: task.title,
        collaborationId,
      });
    }
    return toTaskDto(task);
  }

  async listBoard(userId: string, collaborationId: string): Promise<TaskDto[]> {
    const collaboration = await this.requireCollaboration(collaborationId);
    await requireMembership(this.memberRepo, collaborationId, collaboration.ownerId.toString(), userId);

    const tasks = await this.taskRepo.listByCollaboration(collaborationId);
    return tasks.map(toTaskDto);
  }

  async getTask(userId: string, taskId: string): Promise<TaskDto> {
    const task = await this.requireTask(taskId);
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());
    await requireMembership(this.memberRepo, task.collaborationId.toString(), collaboration.ownerId.toString(), userId);
    return toTaskDto(task);
  }

  async updateTask(userId: string, taskId: string, dto: UpdateTaskDto): Promise<TaskDto> {
    const task = await this.requireTask(taskId);
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());
    await requireMembership(this.memberRepo, task.collaborationId.toString(), collaboration.ownerId.toString(), userId);

    if (dto.assignedMemberId) {
      await this.assertIsMemberUser(collaboration.ownerId.toString(), task.collaborationId.toString(), dto.assignedMemberId);
    }

    const update: UpdateTaskInput = {
      ...dto,
      assignedMemberId: dto.assignedMemberId ? new Types.ObjectId(dto.assignedMemberId) : undefined,
    };
    const updated = await this.taskRepo.updateById(taskId, update);
    if (!updated) {
      throw ApiError.notFound('Task not found');
    }
    if (
      dto.assignedMemberId &&
      dto.assignedMemberId !== userId &&
      dto.assignedMemberId !== task.assignedMemberId?.toString()
    ) {
      emitAppEvent('peers.task_assigned', {
        assigneeId: dto.assignedMemberId,
        actorId: userId,
        taskId: updated.id as string,
        taskTitle: updated.title,
        collaborationId: task.collaborationId.toString(),
      });
    }
    return toTaskDto(updated);
  }

  async updateTaskStatus(userId: string, taskId: string, status: TaskStatus): Promise<TaskDto> {
    const task = await this.requireTask(taskId);
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());
    await requireMembership(this.memberRepo, task.collaborationId.toString(), collaboration.ownerId.toString(), userId);

    const updated = await this.taskRepo.setStatus(taskId, status);
    if (!updated) {
      throw ApiError.notFound('Task not found');
    }
    if (status === 'completed' && task.status !== 'completed') {
      const members = await this.memberRepo.listByCollaboration(task.collaborationId.toString());
      const recipientIds = members.map((m) => m.userId.toString()).filter((id) => id !== userId);
      if (recipientIds.length > 0) {
        emitAppEvent('peers.task_completed', {
          recipientIds,
          actorId: userId,
          taskId: updated.id as string,
          taskTitle: updated.title,
          collaborationId: task.collaborationId.toString(),
        });
      }
    }
    return toTaskDto(updated);
  }

  async deleteTask(userId: string, taskId: string): Promise<void> {
    const task = await this.requireTask(taskId);
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());

    if (task.createdBy.toString() !== userId) {
      await assertCanManageCollaboration(
        this.memberRepo,
        task.collaborationId.toString(),
        collaboration.ownerId.toString(),
        userId,
        'Only the task creator or a project manager can delete this task',
      );
    }

    const [comments, attachments] = await Promise.all([
      this.commentRepo.listByTask(taskId),
      this.attachmentRepo.listByTask(taskId),
    ]);
    await Promise.all([
      ...comments.map((comment) => this.commentRepo.deleteById(comment.id as string)),
      ...attachments.map(async (attachment) => {
        await this.cloudinary.deleteAsset(attachment.publicId, attachment.type);
        await this.attachmentRepo.deleteById(attachment.id as string);
      }),
    ]);

    await this.taskRepo.deleteById(taskId);
  }

  // ------------------------------------------------------------- Comments

  async addComment(userId: string, taskId: string, text: string): Promise<TaskCommentDto> {
    const task = await this.requireTask(taskId);
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());
    await requireMembership(this.memberRepo, task.collaborationId.toString(), collaboration.ownerId.toString(), userId);

    const comment = await this.commentRepo.create({
      taskId: task._id,
      authorId: new Types.ObjectId(userId),
      text,
    });
    await this.taskRepo.incrementCount(taskId, 'commentsCount', 1);
    return toCommentDto(comment);
  }

  async listComments(userId: string, taskId: string): Promise<TaskCommentDto[]> {
    const task = await this.requireTask(taskId);
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());
    await requireMembership(this.memberRepo, task.collaborationId.toString(), collaboration.ownerId.toString(), userId);

    const comments = await this.commentRepo.listByTask(taskId);
    return comments.map(toCommentDto);
  }

  async deleteComment(userId: string, commentId: string): Promise<void> {
    const comment = await this.commentRepo.findById(commentId);
    if (!comment) {
      throw ApiError.notFound('Comment not found');
    }
    const task = await this.requireTask(comment.taskId.toString());
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());

    if (comment.authorId.toString() !== userId) {
      await assertCanManageCollaboration(
        this.memberRepo,
        task.collaborationId.toString(),
        collaboration.ownerId.toString(),
        userId,
        'Only the comment author or a project manager can delete this comment',
      );
    }

    await this.commentRepo.deleteById(commentId);
    await this.taskRepo.incrementCount(task.id as string, 'commentsCount', -1);
  }

  // ---------------------------------------------------------- Attachments

  async addAttachments(userId: string, taskId: string, files: Express.Multer.File[]): Promise<TaskAttachmentDto[]> {
    if (files.length === 0) {
      throw ApiError.badRequest('At least one file is required');
    }
    const task = await this.requireTask(taskId);
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());
    await requireMembership(this.memberRepo, task.collaborationId.toString(), collaboration.ownerId.toString(), userId);

    const types = files.map((file) => assertValidAttachmentFile(file));
    const folder = `sawaar/${env.NODE_ENV}/collaborations/${task.collaborationId.toString()}/tasks/${taskId}`;

    const created = await Promise.all(
      files.map(async (file, index) => {
        const type = types[index];
        const result =
          type === 'image'
            ? await this.cloudinary.uploadImage(file.buffer, folder)
            : type === 'video'
              ? await this.cloudinary.uploadVideo(file.buffer, folder)
              : await this.cloudinary.uploadRaw(file.buffer, folder);

        return this.attachmentRepo.create({
          taskId: task._id,
          uploadedBy: new Types.ObjectId(userId),
          type,
          url: result.url,
          publicId: result.publicId,
          filename: file.originalname,
          bytes: result.bytes,
        });
      }),
    );

    await this.taskRepo.incrementCount(taskId, 'attachmentsCount', created.length);
    return created.map(toAttachmentDto);
  }

  async listAttachments(userId: string, taskId: string): Promise<TaskAttachmentDto[]> {
    const task = await this.requireTask(taskId);
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());
    await requireMembership(this.memberRepo, task.collaborationId.toString(), collaboration.ownerId.toString(), userId);

    const attachments = await this.attachmentRepo.listByTask(taskId);
    return attachments.map(toAttachmentDto);
  }

  async deleteAttachment(userId: string, attachmentId: string): Promise<void> {
    const attachment = await this.attachmentRepo.findById(attachmentId);
    if (!attachment) {
      throw ApiError.notFound('Attachment not found');
    }
    const task = await this.requireTask(attachment.taskId.toString());
    const collaboration = await this.requireCollaboration(task.collaborationId.toString());

    if (attachment.uploadedBy.toString() !== userId) {
      assertOwnership(collaboration.ownerId, userId, 'Only the uploader or the project owner can delete this attachment');
    }

    await this.cloudinary.deleteAsset(attachment.publicId, attachment.type);
    await this.attachmentRepo.deleteById(attachmentId);
    await this.taskRepo.incrementCount(task.id as string, 'attachmentsCount', -1);
  }

  // ------------------------------------------------------------- helpers

  private async assertIsMemberUser(ownerId: string, collaborationId: string, userId: string): Promise<void> {
    if (ownerId === userId) {
      return;
    }
    const membership = await this.memberRepo.findByCollaborationAndUser(collaborationId, userId);
    if (!membership) {
      throw ApiError.badRequest('Assignee must be a member of this collaboration');
    }
  }

  private async requireTask(taskId: string): Promise<TaskDocument> {
    const task = await this.taskRepo.findById(taskId);
    if (!task) {
      throw ApiError.notFound('Task not found');
    }
    return task;
  }

  private async requireCollaboration(collaborationId: string) {
    const collaboration = await this.collaborationRepo.findById(collaborationId);
    if (!collaboration) {
      throw ApiError.notFound('Collaboration not found');
    }
    return collaboration;
  }
}

export const taskService = new TaskService();
