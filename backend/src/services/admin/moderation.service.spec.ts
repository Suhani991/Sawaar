import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { UserRole } from '@sawaar/shared';
import { ModerationService } from '@services/admin/moderation.service';
import type { AdminActionContext } from '@services/admin/admin-user.service';
import {
  createMockPostRepo,
  createMockCommentRepo,
  createMockProjectRepo,
  createMockCollaborationRepo,
  createMockModerationActionRepo,
  makeModerationAction,
} from '@services/admin/test-mocks';
import type { AuditService } from '@services/admin/audit.service';
import type { ReportService } from '@services/report.service';

function fakeAuditService(): AuditService {
  return { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
}

function fakeReportService(overrides: Partial<{ resolveReport: unknown }> = {}): ReportService {
  return {
    resolveReport: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as ReportService;
}

const CTX: AdminActionContext = {
  adminId: new Types.ObjectId().toString(),
  adminRole: UserRole.ADMIN,
  ipAddress: '127.0.0.1',
};

const TARGET_ID = new Types.ObjectId().toString();

function buildService(overrides: Partial<Record<string, unknown>> = {}) {
  return new ModerationService(
    (overrides.postRepo as never) ?? createMockPostRepo(),
    (overrides.commentRepo as never) ?? createMockCommentRepo(),
    (overrides.portfolioProjectRepo as never) ?? createMockProjectRepo(),
    (overrides.collaborationRepo as never) ?? createMockCollaborationRepo(),
    (overrides.moderationActionRepo as never) ?? createMockModerationActionRepo(),
    (overrides.auditSvc as never) ?? fakeAuditService(),
    (overrides.reportSvc as never) ?? fakeReportService(),
  );
}

describe('ModerationService.moderate', () => {
  it('routes a post target to the post repository', async () => {
    const postRepo = createMockPostRepo();
    const service = buildService({ postRepo });

    await service.moderate(CTX, { targetType: 'post', targetId: TARGET_ID, action: 'hide' });

    expect(postRepo.setModerationStatus).toHaveBeenCalledWith(TARGET_ID, 'hidden');
  });

  it('routes a comment target to the comment repository', async () => {
    const commentRepo = createMockCommentRepo();
    const service = buildService({ commentRepo });

    await service.moderate(CTX, { targetType: 'comment', targetId: TARGET_ID, action: 'remove' });

    expect(commentRepo.setModerationStatus).toHaveBeenCalledWith(TARGET_ID, 'removed');
  });

  it('routes a portfolioProject target to the portfolio project repository', async () => {
    const portfolioProjectRepo = createMockProjectRepo();
    const service = buildService({ portfolioProjectRepo });

    await service.moderate(CTX, { targetType: 'portfolioProject', targetId: TARGET_ID, action: 'restore' });

    expect(portfolioProjectRepo.setModerationStatus).toHaveBeenCalledWith(TARGET_ID, 'visible');
  });

  it('routes a collaboration target to the collaboration repository', async () => {
    const collaborationRepo = createMockCollaborationRepo();
    const service = buildService({ collaborationRepo });

    await service.moderate(CTX, { targetType: 'collaboration', targetId: TARGET_ID, action: 'hide' });

    expect(collaborationRepo.setModerationStatus).toHaveBeenCalledWith(TARGET_ID, 'hidden');
  });

  it('writes both a ModerationAction and an AdminAuditLog entry for every action', async () => {
    const moderationActionRepo = createMockModerationActionRepo();
    const auditSvc = fakeAuditService();
    const service = buildService({ moderationActionRepo, auditSvc });

    await service.moderate(CTX, { targetType: 'post', targetId: TARGET_ID, action: 'remove', note: 'spam content' });

    expect(moderationActionRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ targetType: 'post', action: 'remove', note: 'spam content' }),
    );
    expect(auditSvc.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'content_removed' }));
  });

  it('auto-resolves the originating report when hiding/removing content prompted by one', async () => {
    const reportSvc = fakeReportService();
    const service = buildService({ reportSvc });
    const reportId = new Types.ObjectId().toString();

    await service.moderate(CTX, { targetType: 'post', targetId: TARGET_ID, action: 'hide', reportId, note: 'ok' });

    expect(reportSvc.resolveReport).toHaveBeenCalledWith(CTX, reportId, 'ok');
  });

  it('does not resolve a report when the action is a restore', async () => {
    const reportSvc = fakeReportService();
    const service = buildService({ reportSvc });

    await service.moderate(CTX, {
      targetType: 'post',
      targetId: TARGET_ID,
      action: 'restore',
      reportId: new Types.ObjectId().toString(),
    });

    expect(reportSvc.resolveReport).not.toHaveBeenCalled();
  });
});

describe('ModerationService.listRecentActions', () => {
  it('maps rows to feed DTOs including targetType/targetId', async () => {
    const row = makeModerationAction({ targetType: 'post', targetId: new Types.ObjectId(TARGET_ID), action: 'hide' });
    const moderationActionRepo = createMockModerationActionRepo({ listRecent: vi.fn().mockResolvedValue([row]) });
    const service = buildService({ moderationActionRepo });

    const result = await service.listRecentActions(null, 20);

    expect(result[0]).toMatchObject({ targetType: 'post', targetId: TARGET_ID, action: 'hide' });
  });
});

describe('ModerationService.getHistory', () => {
  it('delegates to the moderation action repository for the given target', async () => {
    const moderationActionRepo = createMockModerationActionRepo({
      listByTarget: vi.fn().mockResolvedValue([]),
    });
    const service = buildService({ moderationActionRepo });

    await service.getHistory('post', TARGET_ID);

    expect(moderationActionRepo.listByTarget).toHaveBeenCalledWith('post', TARGET_ID);
  });
});
