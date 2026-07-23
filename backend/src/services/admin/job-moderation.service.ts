import { Types } from 'mongoose';
import type { JobStatus } from '@models/job.model';
import type { JobApplicationDocument } from '@models/job-application.model';
import type { AdminJobFilters, IJobRepository } from '@interfaces/job-repository.interface';
import type { IJobApplicationRepository } from '@interfaces/job-application-repository.interface';
import { jobRepository } from '@repositories/job.repository';
import { jobApplicationRepository } from '@repositories/job-application.repository';
import { toJobDto, type JobDto } from '@services/job.service';
import { auditService, type AuditService } from '@services/admin/audit.service';
import type { AdminActionContext } from '@services/admin/admin-user.service';
import { ApiError } from '@utils/ApiError';
import type { NormalizedPagination } from '@utils/pagination';
import type { CursorPayload } from '@utils/cursor-pagination';
import type { PaginatedResult } from '@sawaar/shared';

export interface AdminApplicationDto {
  id: string;
  jobId: string;
  designerId: string;
  status: string;
  coverNote: string | null;
  createdAt: Date;
}

function toApplicationDto(app: JobApplicationDocument): AdminApplicationDto {
  return {
    id: app.id as string,
    jobId: app.jobId.toString(),
    designerId: app.designerId.toString(),
    status: app.status,
    coverNote: app.coverNote,
    createdAt: app.createdAt,
  };
}

/**
 * Job Moderation — admin-wide (every recruiter's) job/application review,
 * wrapping `IJobRepository`/`IJobApplicationRepository` exactly like every
 * other admin service wraps its module. "Recruiters" review reuses
 * `AdminUserService.listUsers({ role: 'recruiter' })` rather than a second
 * listing here; "Reported Jobs" reuses `ReportService`'s queue filtered to
 * `targetType: 'job'` — neither is duplicated in this service.
 */
export class JobModerationService {
  constructor(
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly jobApplicationRepo: IJobApplicationRepository = jobApplicationRepository,
    private readonly auditSvc: AuditService = auditService,
  ) {}

  async listJobs(filters: AdminJobFilters, pagination: NormalizedPagination): Promise<PaginatedResult<JobDto>> {
    const { items, totalItems } = await this.jobRepo.listAdmin(filters, pagination);
    return {
      items: items.map((job) => toJobDto(job)),
      totalItems,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(totalItems / pagination.limit)),
    };
  }

  async listExpiredJobs(pagination: NormalizedPagination): Promise<PaginatedResult<JobDto>> {
    return this.listJobs({ expiredOnly: true }, pagination);
  }

  async setJobStatus(ctx: AdminActionContext, jobId: string, status: JobStatus): Promise<JobDto> {
    const job = await this.jobRepo.findById(jobId);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    const previousStatus = job.status;

    const updated = await this.jobRepo.setStatus(jobId, status);
    if (!updated) {
      throw ApiError.notFound('Job not found');
    }

    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: 'job_status_changed',
      entityType: 'job',
      entityId: new Types.ObjectId(jobId),
      previousValue: { status: previousStatus },
      newValue: { status },
      ipAddress: ctx.ipAddress,
    });

    return toJobDto(updated);
  }

  async listApplicationsForJob(
    jobId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<AdminApplicationDto[]> {
    const rows = await this.jobApplicationRepo.listByJob(jobId, undefined, cursor, fetchLimit);
    return rows.map(toApplicationDto);
  }
}

export const jobModerationService = new JobModerationService();
