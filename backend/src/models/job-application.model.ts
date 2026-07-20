import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per docs/BACKEND_SPEC.md § 1.11, built in Sprint 10 (was speced in Epic 8
 * planning but never implemented — Epic 8 only shipped TalentMatch's
 * proactive recommendation side). Extended beyond the original spec's simpler
 * `'applied'|'shortlisted'|'rejected'|'hired'` status with the sprint's
 * explicit 7-stage hiring pipeline, plus `interviewStatus`/`notes` fields the
 * sprint separately calls out — additive, same "extend not redesign" pattern
 * used throughout this project.
 */
export type ApplicationStatus =
  | 'applied'
  | 'under_review'
  | 'shortlisted'
  | 'interview_scheduled'
  | 'offer_extended'
  | 'accepted'
  | 'rejected';

export type InterviewStatus = 'not_scheduled' | 'scheduled' | 'completed' | 'cancelled';

export interface IApplicationMatchScore {
  score: number;
  /** Human-readable rollup of the deterministic breakdown — no AI call, see job-application.service.ts. */
  explanation: string;
  missingSkills: string[];
  portfolioStrength: number;
  computedAt: Date;
}

export interface IJobApplication {
  jobId: Types.ObjectId;
  designerId: Types.ObjectId;
  coverNote: string | null;
  resumeUrl: string | null;
  resumePublicId: string | null;
  attachedPortfolioProjectId: Types.ObjectId | null;
  matchScore: IApplicationMatchScore | null;
  status: ApplicationStatus;
  interviewStatus: InterviewStatus;
  interviewAt: Date | null;
  /** Recruiter-private — never exposed to the designer viewing their own application. */
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const matchScoreSchema = new Schema<IApplicationMatchScore>(
  {
    score: { type: Number, required: true, min: 0, max: 100 },
    explanation: { type: String, required: true },
    missingSkills: { type: [String], default: [] },
    portfolioStrength: { type: Number, required: true, min: 0, max: 100 },
    computedAt: { type: Date, required: true },
  },
  { _id: false },
);

const jobApplicationSchema = new Schema<IJobApplication>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
    designerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    coverNote: { type: String, maxlength: 2000, default: null },
    resumeUrl: { type: String, default: null },
    resumePublicId: { type: String, default: null },
    attachedPortfolioProjectId: {
      type: Schema.Types.ObjectId,
      ref: 'PortfolioProject',
      default: null,
    },
    matchScore: { type: matchScoreSchema, default: null },
    status: {
      type: String,
      enum: [
        'applied',
        'under_review',
        'shortlisted',
        'interview_scheduled',
        'offer_extended',
        'accepted',
        'rejected',
      ],
      default: 'applied',
    },
    interviewStatus: {
      type: String,
      enum: ['not_scheduled', 'scheduled', 'completed', 'cancelled'],
      default: 'not_scheduled',
    },
    interviewAt: { type: Date, default: null },
    notes: { type: String, maxlength: 2000, default: null },
  },
  { timestamps: true },
);

// One application per designer per job — apply is idempotent-unique, exactly
// like Follow/Like; re-applying after a withdraw (hard delete) is allowed.
jobApplicationSchema.index({ jobId: 1, designerId: 1 }, { unique: true });
jobApplicationSchema.index({ jobId: 1, status: 1 }); // recruiter's pipeline view, filtered by stage
jobApplicationSchema.index({ designerId: 1, createdAt: -1 }); // "my applications" listing

export type JobApplicationDocument = HydratedDocument<IJobApplication>;
export const JobApplicationModel = model<IJobApplication>('JobApplication', jobApplicationSchema);
