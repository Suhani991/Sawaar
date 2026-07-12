import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per docs/BACKEND_SPEC.md § 1.19 (`TalentMatch` proactive discovery output),
 * extended in Sprint 6 with the explainability fields the sprint requires:
 * `deterministicScore` (the pre-AI, fully reproducible score — kept alongside
 * the AI-adjusted `score` for auditability), `confidence`, `matchedSkills`/
 * `missingSkills`, `portfolioStrength`, a per-factor `breakdown`, and
 * `summary`/`reasons`/`interviewPriority` for the "AI Explanation" output.
 */
export type InterviewPriority = 'high' | 'medium' | 'low';

export interface IScoreBreakdown {
  requiredSkills: number;
  preferredSkills: number;
  portfolioCategory: number;
  styleSenseTags: number;
  trendScore: number;
  experienceLevel: number;
  softwareSkills: number;
  portfolioQuality: number;
  education: number;
}

export interface IJobRecommendation {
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
  /**
   * A snapshot of the designer's best public portfolio project, denormalized
   * at generation time (the same "avoid a read-time join" pattern as
   * PortfolioProject.thumbnailUrl) — the scoring pass already loads every
   * candidate's full portfolio, so capturing this here is free; fetching it
   * again per row when the recruiter dashboard lists candidates would not be.
   */
  topProjectId: Types.ObjectId | null;
  topProjectTitle: string | null;
  topProjectThumbnailUrl: string | null;
  computedAt: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const scoreBreakdownSchema = new Schema<IScoreBreakdown>(
  {
    requiredSkills: { type: Number, required: true },
    preferredSkills: { type: Number, required: true },
    portfolioCategory: { type: Number, required: true },
    styleSenseTags: { type: Number, required: true },
    trendScore: { type: Number, required: true },
    experienceLevel: { type: Number, required: true },
    softwareSkills: { type: Number, required: true },
    portfolioQuality: { type: Number, required: true },
    education: { type: Number, required: true },
  },
  { _id: false },
);

const jobRecommendationSchema = new Schema<IJobRecommendation>(
  {
    jobId: {
      type: Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    designerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    score: { type: Number, required: true, min: 0, max: 100 },
    deterministicScore: { type: Number, required: true, min: 0, max: 100 },
    confidence: { type: Number, required: true, min: 0, max: 100 },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    portfolioStrength: { type: Number, required: true, min: 0, max: 100 },
    breakdown: { type: scoreBreakdownSchema, required: true },
    summary: { type: String, required: true, maxlength: 500 },
    reasons: { type: [String], default: [] },
    interviewPriority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      required: true,
    },
    rank: { type: Number, default: null },
    topProjectId: {
      type: Schema.Types.ObjectId,
      ref: 'PortfolioProject',
      default: null,
    },
    topProjectTitle: { type: String, default: null },
    topProjectThumbnailUrl: { type: String, default: null },
    computedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

jobRecommendationSchema.index({ jobId: 1, designerId: 1 }, { unique: true });
jobRecommendationSchema.index({ jobId: 1, score: -1 });
jobRecommendationSchema.index({ designerId: 1, score: -1 });
jobRecommendationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type JobRecommendationDocument = HydratedDocument<IJobRecommendation>;
export const JobRecommendationModel = model<IJobRecommendation>(
  'JobRecommendation',
  jobRecommendationSchema,
);
