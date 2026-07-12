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
import { jobRepository } from '@repositories/job.repository';
import { profileRepository } from '@repositories/profile.repository';
import { ApiError } from '@utils/ApiError';
import { normalizePagination } from '@utils/pagination';
import { assertOwnership } from '@services/validation.service';
import type { PaginatedResult, PaginationQuery } from '@sawaar/shared';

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
  createdAt: Date;
  updatedAt: Date;
}

export function toJobDto(job: JobDocument): JobDto {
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
  city?: string;
  remote?: boolean;
}

export class JobService {
  constructor(
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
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

  async getJob(jobId: string): Promise<JobDto> {
    const job = await this.requireJob(jobId);
    return toJobDto(job);
  }

  async listMyJobs(
    recruiterId: string,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<JobDto>> {
    const normalized = normalizePagination(pagination);
    const { items, totalItems } = await this.jobRepo.listByRecruiter(recruiterId, normalized);

    return {
      items: items.map(toJobDto),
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
      items: items.map(toJobDto),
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

  private async requireJob(jobId: string): Promise<JobDocument> {
    const job = await this.jobRepo.findById(jobId);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    return job;
  }
}

export const jobService = new JobService();
