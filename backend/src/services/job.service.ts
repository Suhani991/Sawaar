import type {
  IJobLocation,
  ISalaryRange,
  JobDocument,
  JobEmploymentType,
  JobExperienceLevel,
  JobStatus,
} from '@models/job.model';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IBookmarkRepository } from '@interfaces/bookmark-repository.interface';
import type { IFollowRepository } from '@interfaces/follow-repository.interface';
import { jobRepository } from '@repositories/job.repository';
import { profileRepository } from '@repositories/profile.repository';
import { bookmarkRepository } from '@repositories/bookmark.repository';
import { followRepository } from '@repositories/follow.repository';
import { ApiError } from '@utils/ApiError';
import { normalizePagination } from '@utils/pagination';
import { assertOwnership } from '@services/validation.service';
import type { PaginatedResult, PaginationQuery } from '@sawaar/shared';
import { emitAppEvent } from '@events/app-events';

const MAX_JOB_FOLLOWERS_NOTIFIED = 500;

export interface JobDto {
  id: string;
  recruiterId: string;
  title: string;
  companyName: string | null;
  description: string;
  category: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceLevel: JobExperienceLevel | null;
  location: IJobLocation | null;
  type: JobEmploymentType;
  salaryRange: ISalaryRange | null;
  deadline: Date | null;
  status: JobStatus;
  applicationsCount: number;
  viewsCount: number;
  bookmarksCount: number;
  /** Per-viewer — false for an anonymous viewer, never derived from live-counting the Bookmark collection at render time. */
  bookmarkedByMe: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function toJobDto(job: JobDocument, bookmarkedByMe = false): JobDto {
  return {
    id: job.id as string,
    recruiterId: job.recruiterId.toString(),
    title: job.title,
    companyName: job.companyName,
    description: job.description,
    category: job.category,
    requiredSkills: job.requiredSkills,
    preferredSkills: job.preferredSkills,
    experienceLevel: job.experienceLevel,
    location: job.location,
    type: job.type,
    salaryRange: job.salaryRange,
    deadline: job.deadline,
    status: job.status,
    applicationsCount: job.applicationsCount,
    viewsCount: job.viewsCount,
    bookmarksCount: job.bookmarksCount,
    bookmarkedByMe,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}

export interface CreateJobDto {
  title: string;
  companyName?: string;
  description: string;
  category: string;
  requiredSkills?: string[];
  preferredSkills?: string[];
  experienceLevel?: JobExperienceLevel;
  location?: IJobLocation;
  type: JobEmploymentType;
  salaryRange?: ISalaryRange;
  deadline?: Date;
  status?: JobStatus;
}

export type UpdateJobDto = Partial<CreateJobDto>;

export interface ListPublicJobsQuery {
  q?: string;
  skill?: string;
  category?: string;
  type?: JobEmploymentType;
  experienceLevel?: JobExperienceLevel;
  city?: string;
  remote?: boolean;
  minSalary?: number;
  maxSalary?: number;
}

export class JobService {
  constructor(
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly bookmarkRepo: IBookmarkRepository = bookmarkRepository,
    private readonly followRepo: IFollowRepository = followRepository,
  ) {}

  async createJob(recruiterId: string, dto: CreateJobDto): Promise<JobDto> {
    if (dto.deadline && dto.deadline.getTime() <= Date.now()) {
      throw ApiError.badRequest('deadline must be in the future');
    }

    // A recruiter's own company name is a sensible default so every posting
    // doesn't require re-typing it, but the field stays independently
    // editable per-job (a recruiter agency might post for multiple brands).
    let companyName = dto.companyName;
    if (!companyName) {
      const profile = await this.profileRepo.findByUserId(recruiterId);
      companyName = profile?.company?.name;
    }

    const job = await this.jobRepo.create({
      recruiterId,
      ...dto,
      companyName,
    });
    return toJobDto(job);
  }

  async getJob(jobId: string, requestingUserId?: string): Promise<JobDto> {
    const job = await this.requireJob(jobId);

    if (job.recruiterId.toString() !== requestingUserId) {
      await this.jobRepo.incrementCount(jobId, 'viewsCount', 1);
      job.viewsCount += 1;
    }

    const bookmarkedByMe = requestingUserId
      ? await this.bookmarkRepo.exists(requestingUserId, 'job', jobId)
      : false;

    return toJobDto(job, bookmarkedByMe);
  }

  async listMyJobs(
    recruiterId: string,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<JobDto>> {
    const normalized = normalizePagination(pagination);
    const { items, totalItems } = await this.jobRepo.listByRecruiter(recruiterId, normalized);

    return {
      items: items.map((job) => toJobDto(job)),
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  async listPublicJobs(
    query: ListPublicJobsQuery,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<JobDto>> {
    const normalized = normalizePagination(pagination);
    const { items, totalItems } = await this.jobRepo.listPublic(query, normalized);

    return {
      items: items.map((job) => toJobDto(job)),
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  async updateJob(recruiterId: string, jobId: string, dto: UpdateJobDto): Promise<JobDto> {
    const job = await this.requireJob(jobId);
    assertOwnership(job.recruiterId, recruiterId);

    if (dto.deadline && dto.deadline.getTime() <= Date.now()) {
      throw ApiError.badRequest('deadline must be in the future');
    }

    const updated = await this.jobRepo.updateById(jobId, dto);
    if (!updated) {
      throw ApiError.notFound('Job not found');
    }
    return toJobDto(updated);
  }

  async deleteJob(recruiterId: string, jobId: string): Promise<void> {
    const job = await this.requireJob(jobId);
    assertOwnership(job.recruiterId, recruiterId);
    await this.jobRepo.deleteById(jobId);
  }

  async publishJob(recruiterId: string, jobId: string): Promise<JobDto> {
    const job = await this.requireJob(jobId);
    assertOwnership(job.recruiterId, recruiterId);

    if (job.status !== 'draft') {
      throw ApiError.badRequest('Only a draft job can be published');
    }
    const published = await this.setStatus(jobId, 'open');
    const recipientIds = await this.followRepo.listFollowerIds(recruiterId, MAX_JOB_FOLLOWERS_NOTIFIED);
    if (recipientIds.length > 0) {
      emitAppEvent('jobs.job_posted', { recipientIds, recruiterId, jobId, jobTitle: published.title });
    }
    return published;
  }

  async unpublishJob(recruiterId: string, jobId: string): Promise<JobDto> {
    const job = await this.requireJob(jobId);
    assertOwnership(job.recruiterId, recruiterId);

    if (job.status !== 'open') {
      throw ApiError.badRequest('Only an open job can be unpublished');
    }
    return this.setStatus(jobId, 'draft');
  }

  /** Terminal — an archived job never reappears in any listing and can't be un-archived (create a new posting instead, or duplicate this one). */
  async archiveJob(recruiterId: string, jobId: string): Promise<JobDto> {
    const job = await this.requireJob(jobId);
    assertOwnership(job.recruiterId, recruiterId);
    return this.setStatus(jobId, 'archived');
  }

  /** Clones a posting into a new draft — lets a recruiter reuse a job's fields for a similar role without retyping everything. */
  async duplicateJob(recruiterId: string, jobId: string): Promise<JobDto> {
    const job = await this.requireJob(jobId);
    assertOwnership(job.recruiterId, recruiterId);

    const copy = await this.jobRepo.create({
      recruiterId,
      title: `${job.title} (Copy)`,
      companyName: job.companyName ?? undefined,
      description: job.description,
      category: job.category,
      requiredSkills: job.requiredSkills,
      preferredSkills: job.preferredSkills,
      experienceLevel: job.experienceLevel ?? undefined,
      location: job.location ?? undefined,
      type: job.type,
      salaryRange: job.salaryRange ?? undefined,
      deadline: job.deadline ?? undefined,
      status: 'draft',
    });
    return toJobDto(copy);
  }

  private async setStatus(jobId: string, status: JobStatus): Promise<JobDto> {
    const updated = await this.jobRepo.setStatus(jobId, status);
    if (!updated) {
      throw ApiError.notFound('Job not found');
    }
    return toJobDto(updated);
  }

  private async requireJob(jobId: string): Promise<JobDocument> {
    const job = await this.jobRepo.findById(jobId);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    return job;
  }
}

export const jobService = new JobService();
