import { Schema, model, type HydratedDocument } from 'mongoose';
import type { IRankedTerm } from '@models/recruiter-metrics.model';

/** A named point in the community growth curve — e.g. "how many users had signed up by this week." */
export interface IGrowthPoint {
  periodStart: Date;
  newUsers: number;
  cumulativeUsers: number;
}

export interface ITrendingPostRef {
  postId: string;
  trendingScore: number;
}

/**
 * The platform-wide "Community Analytics" cache — a single document
 * (`scope: 'platform'` is a constant, unique key), refreshed lazily and
 * identical for every viewer, so it's the one Analytics collection actually
 * worth fronting with `TtlCache` (Sprint 14's seam) rather than re-reading
 * Mongo on every dashboard load.
 */
export interface ICommunityMetrics {
  scope: 'platform';
  trendingPosts: ITrendingPostRef[];
  mostActiveDesignerIds: string[];
  popularCategories: IRankedTerm[];
  popularSkills: IRankedTerm[];
  trendingColors: IRankedTerm[];
  trendingFabrics: IRankedTerm[];
  trendingStyles: IRankedTerm[];
  topAiTags: IRankedTerm[];
  growthByWeek: IGrowthPoint[];
  computedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const rankedTermSchema = new Schema<IRankedTerm>({ term: String, count: Number }, { _id: false });
const trendingPostRefSchema = new Schema<ITrendingPostRef>(
  { postId: String, trendingScore: Number },
  { _id: false },
);
const growthPointSchema = new Schema<IGrowthPoint>(
  { periodStart: Date, newUsers: Number, cumulativeUsers: Number },
  { _id: false },
);

const communityMetricsSchema = new Schema<ICommunityMetrics>(
  {
    scope: { type: String, enum: ['platform'], required: true, unique: true },
    trendingPosts: { type: [trendingPostRefSchema], default: [] },
    mostActiveDesignerIds: { type: [String], default: [] },
    popularCategories: { type: [rankedTermSchema], default: [] },
    popularSkills: { type: [rankedTermSchema], default: [] },
    trendingColors: { type: [rankedTermSchema], default: [] },
    trendingFabrics: { type: [rankedTermSchema], default: [] },
    trendingStyles: { type: [rankedTermSchema], default: [] },
    topAiTags: { type: [rankedTermSchema], default: [] },
    growthByWeek: { type: [growthPointSchema], default: [] },
    computedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

export type CommunityMetricsDocument = HydratedDocument<ICommunityMetrics>;
export const CommunityMetricsModel = model<ICommunityMetrics>('CommunityMetrics', communityMetricsSchema);
