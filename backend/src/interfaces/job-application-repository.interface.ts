import type { Types } from 'mongoose';
import type {
  ApplicationStatus,
  IApplicationMatchScore,
  InterviewStatus,
  JobApplicationDocument,
} from '@models/job-application.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreateJobApplicationInput {
  jobId: Types.ObjectId;
  designerId: Types.ObjectId;
  coverNote?: string;
  resumeUrl?: string;
  resumePublicId?: string;
  attachedPortfolioProjectId?: Types.ObjectId;
  matchScore?: IApplicationMatchScore;
}

export interface UpdateJobApplicationStatusInput {
  status?: ApplicationStatus;
  interviewStatus?: InterviewStatus;
  interviewAt?: Date | null;
  notes?: string;
}

export interface IJobApplicationRepository {
  create(input: CreateJobApplicationInput): Promise<JobApplicationDocument>;
  findById(id: string): Promise<JobApplicationDocument | null>;
  findByJobAndDesigner(jobId: string, designerId: string): Promise<JobApplicationDocument | null>;
  updateStatus(id: string, input: UpdateJobApplicationStatusInput): Promise<JobApplicationDocument | null>;
  deleteById(id: string): Promise<void>;
  /** "My applications" — a designer's own, newest first. */
  listByDesigner(
    designerId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<JobApplicationDocument[]>;
  /** A recruiter's applicant-review queue for one job, optionally filtered by pipeline stage. */
  listByJob(
    jobId: string,
    status: ApplicationStatus | undefined,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<JobApplicationDocument[]>;
  countByJob(jobId: string): Promise<number>;
  /** Sprint 15 (Analytics) — a designer's total applications submitted, across every job. */
  countByDesigner(designerId: string): Promise<number>;
  /** Sprint 15 (Analytics) — a designer's own pipeline-stage breakdown, across every job applied to; feeds "TalentMatch Success Rate". */
  countByStatusForDesigner(designerId: string): Promise<Record<ApplicationStatus, number>>;
  /** Every application against any of these jobs, newest first, capped — feeds recruiter dashboard "recent activity" and analytics aggregations. */
  listByJobIds(jobIds: string[], limit: number): Promise<JobApplicationDocument[]>;
  countByJobIds(jobIds: string[]): Promise<number>;
  countByJobIdsAndStatus(jobIds: string[], status: ApplicationStatus): Promise<number>;
  /** Pipeline-stage breakdown across every job in `jobIds` — one aggregation, not one count query per stage. */
  countByStatusForJobs(jobIds: string[]): Promise<Record<ApplicationStatus, number>>;
  /** Designers ranked by how many applications they've submitted across `jobIds` — "Most Active Designers". */
  topApplicantsForJobs(
    jobIds: string[],
    limit: number,
  ): Promise<Array<{ designerId: string; applicationCount: number }>>;
  averageMatchScoreForJobs(jobIds: string[]): Promise<number | null>;
  /** Sprint 16 (Admin Panel) — dashboard KPI: total applications platform-wide. */
  countAll(): Promise<number>;
}
