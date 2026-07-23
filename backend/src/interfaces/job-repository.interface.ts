import type {
  IJobLocation,
  ISalaryRange,
  JobDocument,
  JobEmploymentType,
  JobExperienceLevel,
  JobStatus,
} from '@models/job.model';
import type { NormalizedPagination } from '@utils/pagination';

export interface CreateJobInput {
  recruiterId: string;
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

export type UpdateJobInput = Partial<Omit<CreateJobInput, 'recruiterId'>>;

export interface PublicJobFilters {
  q?: string;
  skill?: string;
  category?: string;
  type?: JobEmploymentType;
  experienceLevel?: JobExperienceLevel;
  city?: string;
  remote?: boolean;
  /** Sprint 14 (Smart Search) — matches jobs whose salaryRange overlaps [minSalary, maxSalary]. */
  minSalary?: number;
  maxSalary?: number;
}

export interface JobListResult {
  items: JobDocument[];
  totalItems: number;
}

export type JobCountField = 'viewsCount' | 'bookmarksCount' | 'applicationsCount';

/** Sprint 16 (Admin Panel) — Job Moderation's admin-wide (not recruiter-scoped) listing. */
export interface AdminJobFilters {
  status?: JobStatus;
  recruiterId?: string;
  category?: string;
  q?: string;
  /** Open jobs whose deadline has already passed. */
  expiredOnly?: boolean;
}

export interface IJobRepository {
  create(input: CreateJobInput): Promise<JobDocument>;
  findById(id: string): Promise<JobDocument | null>;
  updateById(id: string, input: UpdateJobInput): Promise<JobDocument | null>;
  deleteById(id: string): Promise<void>;
  listByRecruiter(recruiterId: string, pagination: NormalizedPagination): Promise<JobListResult>;
  /** Unbounded (but capped) fetch of every job a recruiter owns — feeds dashboard/analytics aggregation, which needs the whole set, not a page of it (mirrors PortfolioProject.findAllByOwner). */
  listAllByRecruiter(recruiterId: string): Promise<JobDocument[]>;
  listPublic(filters: PublicJobFilters, pagination: NormalizedPagination): Promise<JobListResult>;
  incrementCount(id: string, field: JobCountField, delta: number): Promise<void>;
  setStatus(id: string, status: JobStatus): Promise<JobDocument | null>;
  /** Admin-wide job listing across every recruiter — Job Moderation's table. */
  listAdmin(filters: AdminJobFilters, pagination: NormalizedPagination): Promise<JobListResult>;
  /** Dashboard KPIs: total jobs, or scoped by status. */
  count(filters: { status?: JobStatus }): Promise<number>;
}
