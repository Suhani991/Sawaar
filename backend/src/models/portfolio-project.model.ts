import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { MODERATION_STATUS_VALUES, type ModerationStatus } from '@models/moderation-status';

/**
 * Per docs/BACKEND_SPEC.md § 1.3, extended with Sprint 4's explicit fields
 * (subcategory, tags, designProcess, materialsUsed, projectDate). One
 * consolidation: the spec's `status: draft|published` and this sprint's
 * requested `visibility` field both answer "who can see this" — merged into
 * one `visibility` enum instead of keeping two overlapping concepts.
 *
 * `aggregateAiTags` / `latestTrendScore` stay empty/null until Epic 4/6
 * (StyleSense/TrendPulse) populate them — this is the AI foundation the
 * sprint brief refers to, not implemented here.
 */
export type ProjectVisibility = 'public' | 'private' | 'draft';

export interface IAggregateAiTags {
  garmentTypes: string[];
  styles: string[];
  colorPalette: string[];
  fabrics: string[];
  keywords: string[];
  /** Sprint 14 (Smart Search) — rolled up from AIImageAnalysis for Portfolio Search's season/occasion/pattern/fashion-category filters. Additive; empty until a project's media is (re-)analyzed. */
  seasons: string[];
  occasions: string[];
  patterns: string[];
  fashionCategories: string[];
}

export interface ILatestTrendScore {
  score: number;
  confidence: number;
  computedAt: Date;
}

export interface IPortfolioProject {
  ownerId: Types.ObjectId;
  title: string;
  description: string | null;
  category: string;
  subcategory: string | null;
  tags: string[];
  designProcess: string | null;
  materialsUsed: string[];
  projectDate: Date | null;
  visibility: ProjectVisibility;
  thumbnailMediaId: Types.ObjectId | null;
  /** Denormalized snapshot of the thumbnail media's URL — avoids an N+1 lookup per card in a grid. */
  thumbnailUrl: string | null;
  mediaCount: number;
  aggregateAiTags: IAggregateAiTags;
  latestTrendScore: ILatestTrendScore | null;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  /** Sprint 15 (Analytics) — denormalized total, incremented on each non-owner project read. Mirrors Post.viewsCount/Job.viewsCount. */
  viewsCount: number;
  /** Sprint 16 (Admin Panel) — moderation state; see models/moderation-status.ts. */
  moderationStatus: ModerationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const aggregateAiTagsSchema = new Schema<IAggregateAiTags>(
  {
    garmentTypes: { type: [String], default: [] },
    styles: { type: [String], default: [] },
    colorPalette: { type: [String], default: [] },
    fabrics: { type: [String], default: [] },
    keywords: { type: [String], default: [] },
    seasons: { type: [String], default: [] },
    occasions: { type: [String], default: [] },
    patterns: { type: [String], default: [] },
    fashionCategories: { type: [String], default: [] },
  },
  { _id: false },
);

const latestTrendScoreSchema = new Schema<ILatestTrendScore>(
  {
    score: { type: Number, min: 0, max: 100, required: true },
    confidence: { type: Number, min: 0, max: 100, required: true },
    computedAt: { type: Date, required: true },
  },
  { _id: false },
);

const portfolioProjectSchema = new Schema<IPortfolioProject>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, maxlength: 3000, default: null },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    subcategory: { type: String, trim: true, maxlength: 100, default: null },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (value: string[]) => value.length <= 20,
        message: 'A project may have at most 20 tags',
      },
    },
    designProcess: { type: String, maxlength: 5000, default: null },
    materialsUsed: {
      type: [String],
      default: [],
      validate: {
        validator: (value: string[]) => value.length <= 30,
        message: 'A project may list at most 30 materials',
      },
    },
    projectDate: { type: Date, default: null },
    visibility: {
      type: String,
      enum: ['public', 'private', 'draft'],
      default: 'public',
    },
    thumbnailMediaId: {
      type: Schema.Types.ObjectId,
      ref: 'PortfolioMedia',
      default: null,
    },
    thumbnailUrl: { type: String, default: null },
    mediaCount: { type: Number, default: 0, min: 0 },
    aggregateAiTags: { type: aggregateAiTagsSchema, default: () => ({}) },
    latestTrendScore: { type: latestTrendScoreSchema, default: null },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    bookmarksCount: { type: Number, default: 0, min: 0 },
    viewsCount: { type: Number, default: 0, min: 0 },
    moderationStatus: { type: String, enum: MODERATION_STATUS_VALUES, default: 'visible' },
  },
  { timestamps: true },
);

portfolioProjectSchema.index({ ownerId: 1, createdAt: -1 });
portfolioProjectSchema.index({ category: 1 });
portfolioProjectSchema.index({ subcategory: 1 });
portfolioProjectSchema.index({ tags: 1 });
portfolioProjectSchema.index({ visibility: 1 });
portfolioProjectSchema.index({ 'aggregateAiTags.keywords': 1 });
// Sprint 14 (Smart Search) — Portfolio Search's garment/style/color/fabric/season/occasion/pattern/category filters.
portfolioProjectSchema.index({ 'aggregateAiTags.garmentTypes': 1 });
portfolioProjectSchema.index({ 'aggregateAiTags.styles': 1 });
portfolioProjectSchema.index({ 'aggregateAiTags.colorPalette': 1 });
portfolioProjectSchema.index({ 'aggregateAiTags.fabrics': 1 });
portfolioProjectSchema.index({ 'aggregateAiTags.seasons': 1 });
portfolioProjectSchema.index({ 'aggregateAiTags.occasions': 1 });
portfolioProjectSchema.index({ 'aggregateAiTags.patterns': 1 });
portfolioProjectSchema.index({ 'aggregateAiTags.fashionCategories': 1 });
portfolioProjectSchema.index({ 'latestTrendScore.score': -1 });
portfolioProjectSchema.index(
  { title: 'text', description: 'text', tags: 'text' },
  { name: 'portfolio_project_search_index' },
);

export type PortfolioProjectDocument = HydratedDocument<IPortfolioProject>;
export const PortfolioProjectModel = model<IPortfolioProject>(
  'PortfolioProject',
  portfolioProjectSchema,
);
