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
  city?: string;
  remote?: boolean;
}

export interface JobListResult {
  items: JobDocument[];
  totalItems: number;
}

export interface IJobRepository {
  create(input: CreateJobInput): Promise<JobDocument>;
  findById(id: string): Promise<JobDocument | null>;
  updateById(id: string, input: UpdateJobInput): Promise<JobDocument | null>;
  deleteById(id: string): Promise<void>;
  listByRecruiter(recruiterId: string, pagination: NormalizedPagination): Promise<JobListResult>;
  listPublic(filters: PublicJobFilters, pagination: NormalizedPagination): Promise<JobListResult>;
}
