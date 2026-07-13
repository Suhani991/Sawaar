import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * A structured Style Mentor artifact (a portfolio review, a career roadmap, …),
 * cached per {owner, type, contextHash}.
 *
 * `contextHash` is the crux of the caching layer: it fingerprints the exact
 * profile/portfolio/trend snapshot the advice was generated from. Asking for the
 * same artifact again while nothing has changed is a cache hit and costs zero AI
 * tokens; change a project or re-run TrendPulse and the hash moves, so the advice
 * is regenerated rather than served stale.
 *
 * `payload` is deliberately a loose Mixed subdocument — each MentorTask has its
 * own response schema (services/ai/mentor/response-schemas.ts) and is Zod-validated
 * on the way in, so the shape is enforced at the trust boundary rather than by
 * nine near-identical Mongoose sub-schemas here.
 */
export const MENTOR_TASKS = [
  'portfolio_review',
  'project_description',
  'career_roadmap',
  'interview_prep',
  'resume_enhancement',
  'portfolio_tips',
] as const;

export type MentorTask = (typeof MENTOR_TASKS)[number];

export interface IMentorRecommendation {
  ownerId: Types.ObjectId;
  task: MentorTask;
  /** Fingerprint of the context snapshot this advice was derived from — the cache key. */
  contextHash: string;
  /** Scopes a per-project artifact (project_description); null for portfolio-wide ones. */
  projectId: Types.ObjectId | null;
  payload: Record<string, unknown>;
  provider: string;
  createdAt: Date;
  updatedAt: Date;
}

const mentorRecommendationSchema = new Schema<IMentorRecommendation>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    task: { type: String, enum: MENTOR_TASKS, required: true },
    contextHash: { type: String, required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'PortfolioProject', default: null },
    payload: { type: Schema.Types.Mixed, required: true },
    provider: { type: String, required: true, default: 'gemini' },
  },
  { timestamps: true },
);

// The cache lookup: "do I already have this artifact for this owner, from this
// exact context?" — one index serves it, and re-generating overwrites in place.
mentorRecommendationSchema.index(
  { ownerId: 1, task: 1, projectId: 1, contextHash: 1 },
  { unique: true },
);
mentorRecommendationSchema.index({ ownerId: 1, createdAt: -1 });

export type MentorRecommendationDocument = HydratedDocument<IMentorRecommendation>;
export const MentorRecommendationModel = model<IMentorRecommendation>(
  'MentorRecommendation',
  mentorRecommendationSchema,
);
