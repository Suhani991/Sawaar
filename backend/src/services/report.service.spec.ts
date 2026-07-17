import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { ReportService } from '@services/report.service';
import type { IReportRepository, CreateReportInput } from '@interfaces/report-repository.interface';
import type { ReportDocument } from '@models/report.model';

function createMockReportRepo(overrides: Partial<IReportRepository> = {}): IReportRepository {
  return {
    create: vi.fn(),
    existsByReporterAndTarget: vi.fn().mockResolvedValue(false),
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
