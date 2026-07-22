import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import type { ApplicationStatus } from '@models/job-application.model';

/** One row per (skill|category, count) — reused for both topSkills and topCategories. */
export interface IRankedTerm {
  term: string;
  count: number;
}

/**
 * A recruiter's current-totals cache — one document per recruiter, refreshed
 * lazily. Builds on top of `RecruiterDashboardService`/`JobAnalyticsService`'s
 * existing live aggregations (job counts, hiring pipeline, match scores) —
 * this collection just adds the rates/top-N lists those services don't
 * already expose, and gives Analytics a single cached read instead of
 * recomputing the whole pipeline on every request.
 */
export interface IRecruiterMetrics {
  recruiterId: Types.ObjectId;
  openJobs: number;
  closedJobs: number;
  draftJobs: number;
  archivedJobs: number;
  applicationsReceived: number;
  avgMatchScore: number;
  shortlisted: number;
  interviewed: number;
  offered: number;
  accepted: number;
  rejected: number;
  /** shortlisted+ / applicationsReceived, 0–100. */
  interviewRate: number;
  /** offered+ / applicationsReceived, 0–100. */
  offerRate: number;
  /** accepted / offered, 0–100. */
  acceptanceRate: number;
  /** The full 7-stage pipeline breakdown (including `applied`/`under_review`, which the named counters above omit) — feeds the "Hiring Funnel" chart untruncated. */
  hiringFunnel: Record<ApplicationStatus, number>;
  topSkills: IRankedTerm[];
  topCategories: IRankedTerm[];
  computedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const rankedTermSchema = new Schema<IRankedTerm>({ term: String, count: Number }, { _id: false });

const recruiterMetricsSchema = new Schema<IRecruiterMetrics>(
  {
    recruiterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    openJobs: { type: Number, default: 0, min: 0 },
    closedJobs: { type: Number, default: 0, min: 0 },
    draftJobs: { type: Number, default: 0, min: 0 },
    archivedJobs: { type: Number, default: 0, min: 0 },
    applicationsReceived: { type: Number, default: 0, min: 0 },
    avgMatchScore: { type: Number, default: 0, min: 0 },
    shortlisted: { type: Number, default: 0, min: 0 },
    interviewed: { type: Number, default: 0, min: 0 },
    offered: { type: Number, default: 0, min: 0 },
    accepted: { type: Number, default: 0, min: 0 },
    rejected: { type: Number, default: 0, min: 0 },
    interviewRate: { type: Number, default: 0, min: 0 },
    offerRate: { type: Number, default: 0, min: 0 },
    acceptanceRate: { type: Number, default: 0, min: 0 },
    hiringFunnel: { type: Schema.Types.Mixed, default: {} },
    topSkills: { type: [rankedTermSchema], default: [] },
    topCategories: { type: [rankedTermSchema], default: [] },
    computedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

export type RecruiterMetricsDocument = HydratedDocument<IRecruiterMetrics>;
export const RecruiterMetricsModel = model<IRecruiterMetrics>('RecruiterMetrics', recruiterMetricsSchema);
