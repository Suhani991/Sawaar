import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { UserRole } from '@sawaar/shared';
import { JobModerationService } from '@services/admin/job-moderation.service';
import type { AdminActionContext } from '@services/admin/admin-user.service';
import { createMockJobRepo, createMockJobApplicationRepo } from '@services/admin/test-mocks';
import type { JobDocument } from '@models/job.model';
import type { JobApplicationDocument } from '@models/job-application.model';
import type { AuditService } from '@services/admin/audit.service';

function fakeAuditService(): AuditService {
  return { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
}

const CTX: AdminActionContext = {
  adminId: new Types.ObjectId().toString(),
  adminRole: UserRole.ADMIN,
  ipAddress: '127.0.0.1',
};

function fakeJob(overrides: Partial<JobDocument> = {}): JobDocument {
  return {
    id: new Types.ObjectId().toString(),
    _id: new Types.ObjectId(),
    recruiterId: new Types.ObjectId(),
    title: 'Senior Draper',
    companyName: null,
    description: 'desc',
    category: 'Bridal',
    requiredSkills: [],
    preferredSkills: [],
    experienceLevel: null,
    location: null,
    type: 'full-time',
    salaryRange: null,
    deadline: null,
    status: 'open',
    applicationsCount: 0,
    viewsCount: 0,
    bookmarksCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as JobDocument;
}

describe('JobModerationService.listJobs', () => {
  it('shapes the admin-wide listing into a PaginatedResult', async () => {
    const job = fakeJob();
    const jobRepo = createMockJobRepo({ listAdmin: vi.fn().mockResolvedValue({ items: [job], totalItems: 1 }) });
    const service = new JobModerationService(jobRepo, createMockJobApplicationRepo(), fakeAuditService());

    const result = await service.listJobs({}, { page: 1, limit: 20, skip: 0 });

    expect(result).toMatchObject({ totalItems: 1, page: 1 });
    expect(result.items[0].id).toBe(job.id);
  });
});

describe('JobModerationService.listExpiredJobs', () => {
  it('filters for open jobs whose deadline has passed', async () => {
    const jobRepo = createMockJobRepo({ listAdmin: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }) });
    const service = new JobModerationService(jobRepo, createMockJobApplicationRepo(), fakeAuditService());

    await service.listExpiredJobs({ page: 1, limit: 20, skip: 0 });

    expect(jobRepo.listAdmin).toHaveBeenCalledWith({ expiredOnly: true }, { page: 1, limit: 20, skip: 0 });
  });
});

describe('JobModerationService.setJobStatus', () => {
  it('updates the status and records an audit log entry', async () => {
    const job = fakeJob({ status: 'open' });
    const jobRepo = createMockJobRepo({
      findById: vi.fn().mockResolvedValue(job),
      setStatus: vi.fn().mockResolvedValue(fakeJob({ ...job, status: 'closed' } as never)),
    });
    const auditSvc = fakeAuditService();
    const service = new JobModerationService(jobRepo, createMockJobApplicationRepo(), auditSvc);

    const result = await service.setJobStatus(CTX, job.id as string, 'closed');

    expect(result.status).toBe('closed');
    expect(auditSvc.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'job_status_changed',
        previousValue: { status: 'open' },
        newValue: { status: 'closed' },
      }),
    );
  });

  it('404s when the job does not exist', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = new JobModerationService(jobRepo, createMockJobApplicationRepo(), fakeAuditService());

    await expect(service.setJobStatus(CTX, 'missing-job', 'closed')).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('JobModerationService.listApplicationsForJob', () => {
  it('maps applications to the lean admin DTO', async () => {
    const app = {
      id: 'app-1',
      jobId: new Types.ObjectId(),
      designerId: new Types.ObjectId(),
      status: 'applied',
      coverNote: 'Excited to apply',
      createdAt: new Date(),
    } as unknown as JobApplicationDocument;
    const jobApplicationRepo = createMockJobApplicationRepo({ listByJob: vi.fn().mockResolvedValue([app]) });
    const service = new JobModerationService(createMockJobRepo(), jobApplicationRepo, fakeAuditService());

    const result = await service.listApplicationsForJob('job-1', null, 20);

    expect(jobApplicationRepo.listByJob).toHaveBeenCalledWith('job-1', undefined, null, 20);
    expect(result[0]).toMatchObject({ id: 'app-1', status: 'applied', coverNote: 'Excited to apply' });
  });
});
