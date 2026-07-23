import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { UserRole } from '@sawaar/shared';
import { ReportService } from '@services/report.service';
import type { AdminActionContext } from '@services/admin/admin-user.service';
import type { IReportRepository, CreateReportInput } from '@interfaces/report-repository.interface';
import type { ReportDocument } from '@models/report.model';
import type { AuditService } from '@services/admin/audit.service';

function fakeAuditService(): AuditService {
  return { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
}

const CTX: AdminActionContext = {
  adminId: new Types.ObjectId().toString(),
  adminRole: UserRole.ADMIN,
  ipAddress: '127.0.0.1',
};

function createMockReportRepo(overrides: Partial<IReportRepository> = {}): IReportRepository {
  return {
    create: vi.fn(),
    existsByReporterAndTarget: vi.fn().mockResolvedValue(false),
    findById: vi.fn().mockResolvedValue(null),
    list: vi.fn().mockResolvedValue([]),
    setStatus: vi.fn().mockResolvedValue(null),
    countByStatus: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

const REPORTER_ID = new Types.ObjectId().toString();
const TARGET_ID = new Types.ObjectId().toString();

function makeReport(input: CreateReportInput): ReportDocument {
  return {
    id: new Types.ObjectId().toString(),
    reporterId: input.reporterId,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason,
    details: input.details ?? null,
    status: 'open',
    createdAt: new Date(),
  } as ReportDocument;
}

describe('ReportService.createReport', () => {
  it('creates a report for a target not yet reported by this user', async () => {
    const reportRepo = createMockReportRepo({ create: vi.fn().mockImplementation(async (input) => makeReport(input)) });
    const service = new ReportService(reportRepo);

    const dto = await service.createReport(REPORTER_ID, {
      targetType: 'post',
      targetId: TARGET_ID,
      reason: 'spam',
    });

    expect(dto).toMatchObject({ reporterId: REPORTER_ID, targetId: TARGET_ID, reason: 'spam', status: 'open' });
  });

  it('rejects a duplicate report from the same user on the same target', async () => {
    const reportRepo = createMockReportRepo({ existsByReporterAndTarget: vi.fn().mockResolvedValue(true) });
    const service = new ReportService(reportRepo);

    await expect(
      service.createReport(REPORTER_ID, { targetType: 'post', targetId: TARGET_ID, reason: 'spam' }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});

describe('ReportService.listReports', () => {
  it('forwards status/targetType filters and shapes the result as a cursor page', async () => {
    const report = makeReport({ reporterId: new Types.ObjectId(REPORTER_ID), targetType: 'post', targetId: new Types.ObjectId(TARGET_ID), reason: 'spam' });
    const reportRepo = createMockReportRepo({ list: vi.fn().mockResolvedValue([report]) });
    const service = new ReportService(reportRepo, fakeAuditService());

    const result = await service.listReports({ status: 'open', targetType: 'post' });

    expect(reportRepo.list).toHaveBeenCalledWith({ status: 'open', targetType: 'post' }, null, 21);
    expect(result.items[0]).toMatchObject({ status: 'open', targetType: 'post' });
    expect(result.hasMore).toBe(false);
  });
});

describe('ReportService.resolveReport / dismissReport', () => {
  it('resolves an open report and records an audit log entry', async () => {
    const report = makeReport({ reporterId: new Types.ObjectId(REPORTER_ID), targetType: 'post', targetId: new Types.ObjectId(TARGET_ID), reason: 'spam' });
    const reportRepo = createMockReportRepo({
      findById: vi.fn().mockResolvedValue(report),
      setStatus: vi.fn().mockResolvedValue({ ...report, status: 'resolved' } as ReportDocument),
    });
    const auditSvc = fakeAuditService();
    const service = new ReportService(reportRepo, auditSvc);

    const result = await service.resolveReport(CTX, report.id as string, 'handled');

    expect(reportRepo.setStatus).toHaveBeenCalledWith(report.id, 'resolved', CTX.adminId, 'handled');
    expect(result.status).toBe('resolved');
    expect(auditSvc.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'report_resolved' }));
  });

  it('dismisses an open report and records "report_dismissed"', async () => {
    const report = makeReport({ reporterId: new Types.ObjectId(REPORTER_ID), targetType: 'post', targetId: new Types.ObjectId(TARGET_ID), reason: 'spam' });
    const reportRepo = createMockReportRepo({
      findById: vi.fn().mockResolvedValue(report),
      setStatus: vi.fn().mockResolvedValue({ ...report, status: 'dismissed' } as ReportDocument),
    });
    const auditSvc = fakeAuditService();
    const service = new ReportService(reportRepo, auditSvc);

    const result = await service.dismissReport(CTX, report.id as string, null);

    expect(result.status).toBe('dismissed');
    expect(auditSvc.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'report_dismissed' }));
  });

  it('404s when the report does not exist', async () => {
    const reportRepo = createMockReportRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = new ReportService(reportRepo, fakeAuditService());

    await expect(service.resolveReport(CTX, 'missing', null)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('rejects reviewing a report that has already been resolved/dismissed', async () => {
    const report = makeReport({ reporterId: new Types.ObjectId(REPORTER_ID), targetType: 'post', targetId: new Types.ObjectId(TARGET_ID), reason: 'spam' });
    const reportRepo = createMockReportRepo({
      findById: vi.fn().mockResolvedValue({ ...report, status: 'resolved' } as ReportDocument),
    });
    const service = new ReportService(reportRepo, fakeAuditService());

    await expect(service.dismissReport(CTX, report.id as string, null)).rejects.toMatchObject({ statusCode: 409 });
  });
});
