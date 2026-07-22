import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * A designer's current-totals cache — one document per owner, refreshed
 * lazily (freshness-checked, same pattern TrendPulse's TrendScore already
 * uses) rather than recomputed on every dashboard load. Everything here is
 * derivable from `PortfolioProject`/`Post`/`Follow`/`JobApplication`/
 * `CollaborationInvitation` — this is a cache, not a second source of truth.
 */
export interface IPortfolioMetrics {
  ownerId: Types.ObjectId;
  totalProfileViews: number;
  totalPortfolioViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalBookmarks: number;
  followersCount: number;
  /** (likes+comments+shares+bookmarks) / views, 0–100 — the "Portfolio Engagement Rate" KPI. */
  engagementRate: number;
  recruiterProfileVisits: number;
  jobApplicationsCount: number;
  collaborationRequestsCount: number;
  acceptedCollaborationsCount: number;
  computedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const portfolioMetricsSchema = new Schema<IPortfolioMetrics>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    totalProfileViews: { type: Number, default: 0, min: 0 },
    totalPortfolioViews: { type: Number, default: 0, min: 0 },
    totalLikes: { type: Number, default: 0, min: 0 },
    totalComments: { type: Number, default: 0, min: 0 },
    totalShares: { type: Number, default: 0, min: 0 },
    totalBookmarks: { type: Number, default: 0, min: 0 },
    followersCount: { type: Number, default: 0, min: 0 },
    engagementRate: { type: Number, default: 0, min: 0 },
    recruiterProfileVisits: { type: Number, default: 0, min: 0 },
    jobApplicationsCount: { type: Number, default: 0, min: 0 },
    collaborationRequestsCount: { type: Number, default: 0, min: 0 },
    acceptedCollaborationsCount: { type: Number, default: 0, min: 0 },
    computedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

export type PortfolioMetricsDocument = HydratedDocument<IPortfolioMetrics>;
export const PortfolioMetricsModel = model<IPortfolioMetrics>('PortfolioMetrics', portfolioMetricsSchema);
