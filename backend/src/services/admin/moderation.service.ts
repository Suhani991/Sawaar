import { Types } from 'mongoose';
import type { ModerationActionDocument, ModerationActionType, ModerationTargetType } from '@models/moderation-action.model';
import type { ModerationStatus } from '@models/moderation-status';
import type { IPostRepository } from '@interfaces/post-repository.interface';
import type { ICommentRepository } from '@interfaces/comment-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { IModerationActionRepository } from '@interfaces/moderation-action-repository.interface';
import { postRepository } from '@repositories/post.repository';
import { commentRepository } from '@repositories/comment.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { collaborationRepository } from '@repositories/collaboration.repository';
import { moderationActionRepository } from '@repositories/moderation-action.repository';
import { auditService, type AuditService } from '@services/admin/audit.service';
import { reportService, type ReportService } from '@services/report.service';
import { ApiError } from '@utils/ApiError';
import type { AdminActionContext } from '@services/admin/admin-user.service';

export type ContentTargetType = 'post' | 'comment' | 'portfolioProject' | 'collaboration';
export type ContentModerationAction = 'hide' | 'remove' | 'restore';

const ACTION_TO_STATUS: Record<ContentModerationAction, ModerationStatus> = {
  hide: 'hidden',
  remove: 'removed',
  restore: 'visible',
};

const ACTION_TO_AUDIT_ACTION = {
  hide: 'content_hidden',
  remove: 'content_removed',
  restore: 'content_restored',
} as const;

export interface ModerateContentInput {
  targetType: ContentTargetType;
  targetId: string;
  action: ContentModerationAction;
  reportId?: string;
  note?: string;
}

export interface ModerationHistoryEntryDto {
  id: string;
  moderatorId: string;
  action: ModerationActionType;
  note: string | null;
  createdAt: Date;
}

function toHistoryDto(row: ModerationActionDocument): ModerationHistoryEntryDto {
  return {
    id: row.id as string,
    moderatorId: row.moderatorId.toString(),
    action: row.action,
    note: row.note,
    createdAt: row.createdAt,
  };
}

export interface ModerationFeedEntryDto extends ModerationHistoryEntryDto {
  targetType: ModerationTargetType;
  targetId: string;
}

function toFeedDto(row: ModerationActionDocument): ModerationFeedEntryDto {
  return { ...toHistoryDto(row), targetType: row.targetType, targetId: row.targetId.toString() };
}

/**
 * The only place any admin-driven content take-down happens. The admin
 * never touches Post/Comment/PortfolioProject/Collaboration repositories
 * directly — this service is the sole caller of each one's
 * `setModerationStatus`, and always writes both a `ModerationAction` (the
 * domain record) and an `AdminAuditLog` row (the generic trail) for every
 * action.
 */
export class ModerationService {
  constructor(
    private readonly postRepo: IPostRepository = postRepository,
    private readonly commentRepo: ICommentRepository = commentRepository,
    private readonly portfolioProjectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly collaborationRepo: ICollaborationRepository = collaborationRepository,
    private readonly moderationActionRepo: IModerationActionRepository = moderationActionRepository,
    private readonly auditSvc: AuditService = auditService,
    private readonly reportSvc: ReportService = reportService,
  ) {}

  async moderate(ctx: AdminActionContext, input: ModerateContentInput): Promise<void> {
    const status = ACTION_TO_STATUS[input.action];
    await this.setStatusFor(input.targetType, input.targetId, status);

    await this.moderationActionRepo.create({
      moderatorId: new Types.ObjectId(ctx.adminId),
      targetType: input.targetType,
      targetId: new Types.ObjectId(input.targetId),
      action: input.action,
      reportId: input.reportId ? new Types.ObjectId(input.reportId) : undefined,
      note: input.note,
    });

    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: ACTION_TO_AUDIT_ACTION[input.action],
      entityType: input.targetType,
      entityId: new Types.ObjectId(input.targetId),
      previousValue: null,
      newValue: { moderationStatus: status },
      ipAddress: ctx.ipAddress,
    });

    // Closing the loop: acting on a reported item resolves the report that
    // prompted it, so the queue doesn't require a second, separate step.
    if (input.reportId && (input.action === 'hide' || input.action === 'remove')) {
      await this.reportSvc.resolveReport(ctx, input.reportId, input.note ?? null);
    }
  }

  async getHistory(targetType: ContentTargetType, targetId: string): Promise<ModerationHistoryEntryDto[]> {
    const rows = await this.moderationActionRepo.listByTarget(targetType, targetId);
    return rows.map(toHistoryDto);
  }

  /** The moderation queue's own activity feed — every hide/remove/restore across every content type, newest first. */
  async listRecentActions(
    cursor: { sortValue: number; id: string } | null,
    fetchLimit: number,
  ): Promise<ModerationFeedEntryDto[]> {
    const rows = await this.moderationActionRepo.listRecent(cursor, fetchLimit);
    return rows.map(toFeedDto);
  }

  private async setStatusFor(targetType: ContentTargetType, targetId: string, status: ModerationStatus): Promise<void> {
    switch (targetType) {
      case 'post':
        return this.postRepo.setModerationStatus(targetId, status);
      case 'comment':
        return this.commentRepo.setModerationStatus(targetId, status);
      case 'portfolioProject':
        return this.portfolioProjectRepo.setModerationStatus(targetId, status);
      case 'collaboration':
        return this.collaborationRepo.setModerationStatus(targetId, status);
      default:
        throw ApiError.badRequest('Unsupported moderation target type');
    }
  }
}

export const moderationService = new ModerationService();
