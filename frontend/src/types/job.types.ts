export type JobExperienceLevel = 'entry' | 'mid' | 'senior';
export type JobEmploymentType = 'full-time' | 'part-time' | 'freelance' | 'internship';
export type JobStatus = 'open' | 'closed' | 'draft' | 'archived';

export interface JobLocation {
  city?: string;
  country?: string;
  remote?: boolean;
}

export interface SalaryRange {
  min?: number;
  max?: number;
  currency?: string;
}

export interface Job {
  id: string;
  recruiterId: string;
  title: string;
  companyName: string | null;
  description: string;
  category: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceLevel: JobExperienceLevel | null;
  location: JobLocation | null;
  type: JobEmploymentType;
  salaryRange: SalaryRange | null;
  deadline: string | null;
  status: JobStatus;
  applicationsCount: number;
  viewsCount: number;
  bookmarksCount: number;
  bookmarkedByMe: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobPayload {
  title: string;
  companyName?: string;
  description: string;
  category: string;
  requiredSkills?: string[];
  preferredSkills?: string[];
  experienceLevel?: JobExperienceLevel;
  location?: JobLocation;
  type: JobEmploymentType;
  salaryRange?: SalaryRange;
  deadline?: string;
  status?: JobStatus;
}

export type UpdateJobPayload = Partial<CreateJobPayload>;
