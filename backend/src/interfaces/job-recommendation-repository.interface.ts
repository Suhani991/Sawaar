import type { Types } from 'mongoose';
import type {
  IScoreBreakdown,
  InterviewPriority,
  JobRecommendationDocument,
} from '@models/job-recommendation.model';
import type { NormalizedPagination } from '@utils/pagination';

export interface UpsertRecommendationInput {
  jobId: Types.ObjectId;
  designerId: Types.ObjectId;
  score: number;
  deterministicScore: number;
  confidence: number;
  matchedSkills: string[];
  missingSkills: string[];
  portfolioStrength: number;
  breakdown: IScoreBreakdown;
  summary: string;
  reasons: string[];
  interviewPriority: InterviewPriority;
  rank: number | null;
  topProjectId: Types.ObjectId | null;
  topProjectTitle: string | null;
  topProjectThumbnailUrl: string | null;
  computedAt: Date;
  expiresAt: Date;
}

export interface RecommendationListFilters {
  minScore?: number;
  interviewPriority?: InterviewPriority;
}

export type RecommendationSort = 'score' | 'rank' | 'computedAt';

export interface RecommendationListResult {
  items: JobRecommendationDocument[];
  totalItems: number;
}

export interface IJobRecommendationRepository {
  upsert(input: UpsertRecommendationInput): Promise<JobRecommendationDocument>;
  findById(id: string): Promise<JobRecommendationDocument | null>;
  existsFreshByJob(jobId: string): Promise<boolean>;
  /** "Recommended Designers" dashboard count — unique designers with a still-fresh recommendation across any of these jobs. */
  countFreshByJobs(jobIds: string[]): Promise<number>;
  listByJob(
    jobId: string,
    filters: RecommendationListFilters,
    sort: RecommendationSort,
    pagination: NormalizedPagination,
  ): Promise<RecommendationListResult>;
  /**
   * Sprint 14 (Smart Search) — "Recommended Jobs" discovery, designer-facing.
   * Reuses the `{designerId:1, score:-1}` index that already existed for
   * this exact lookup (see the model's index list) but was never queried
   * from this side until now — every recommendation was previously only
   * ever read per-job (recruiter-facing), never per-designer.
   */
  listByDesigner(designerId: string, limit: number): Promise<JobRecommendationDocument[]>;
  /** Sprint 16 (Admin Panel/AI Monitoring) — TalentMatch volume: total recommendations ever generated. */
  countAll(): Promise<number>;
}
