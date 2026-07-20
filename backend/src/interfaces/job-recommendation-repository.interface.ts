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
}
