import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

export interface IHomepageConfig {
  heroHeadline: string;
  heroSubheadline: string;
  showTrending: boolean;
  showFeaturedDesigners: boolean;
}

export interface IAiFeatureToggles {
  styleSense: boolean;
  trendPulse: boolean;
  talentMatch: boolean;
  styleMentor: boolean;
}

/**
 * The platform-wide "System Settings" singleton (`scope: 'platform'` is a
 * constant, unique key) — same single-document-cache shape as Sprint 15's
 * `CommunityMetrics`. Covers everything the spec's "System Settings" section
 * asks for (maintenance mode, featured content, trending overrides, homepage
 * config, AI feature toggles) in one collection rather than a second
 * `AdminSettings` collection — see ConfigurationService's module doc for why.
 */
export interface IPlatformConfiguration {
  scope: 'platform';
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  featuredDesignerIds: Types.ObjectId[];
  featuredPortfolioProjectIds: Types.ObjectId[];
  trendingCategoryOverrides: string[];
  homepageConfig: IHomepageConfig;
  aiFeatureToggles: IAiFeatureToggles;
  updatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const homepageConfigSchema = new Schema<IHomepageConfig>(
  {
    heroHeadline: { type: String, default: 'Where Fashion Talent Meets Opportunity' },
    heroSubheadline: { type: String, default: 'Discover designers, portfolios, and jobs shaping the industry.' },
    showTrending: { type: Boolean, default: true },
    showFeaturedDesigners: { type: Boolean, default: true },
  },
  { _id: false },
);

const aiFeatureTogglesSchema = new Schema<IAiFeatureToggles>(
  {
    styleSense: { type: Boolean, default: true },
    trendPulse: { type: Boolean, default: true },
    talentMatch: { type: Boolean, default: true },
    styleMentor: { type: Boolean, default: true },
  },
  { _id: false },
);

const platformConfigurationSchema = new Schema<IPlatformConfiguration>(
  {
    scope: { type: String, enum: ['platform'], required: true, unique: true },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: { type: String, maxlength: 500, default: null },
    featuredDesignerIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    featuredPortfolioProjectIds: { type: [Schema.Types.ObjectId], ref: 'PortfolioProject', default: [] },
    trendingCategoryOverrides: { type: [String], default: [] },
    homepageConfig: { type: homepageConfigSchema, default: () => ({}) },
    aiFeatureToggles: { type: aiFeatureTogglesSchema, default: () => ({}) },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

export type PlatformConfigurationDocument = HydratedDocument<IPlatformConfiguration>;
export const PlatformConfigurationModel = model<IPlatformConfiguration>(
  'PlatformConfiguration',
  platformConfigurationSchema,
);
