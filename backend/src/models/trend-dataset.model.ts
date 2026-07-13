import { Schema, model, type HydratedDocument } from 'mongoose';

/**
 * TrendPulse's curated trend reference set, persisted so an admin can extend
 * or supersede it without a redeploy (per the Sprint 7 dataset strategy). The
 * built-in seed lives in services/ai/trendpulse/trend-reference-data.ts; the
 * TrendDatasetService seeds/reads this collection and falls back to the seed
 * if the collection is empty.
 *
 * Versions are immutable once created — a new curated cycle is a new document
 * with a new `version`, never an in-place edit, so historical TrendScores stay
 * traceable to exactly the reference set that produced them.
 */
export interface ITrendElement {
  label: string;
  weight: number;
}

export interface ITrendDimensions {
  styles: ITrendElement[];
  colors: ITrendElement[];
  garmentTypes: ITrendElement[];
  fabrics: ITrendElement[];
  patterns: ITrendElement[];
  occasions: ITrendElement[];
}

export interface ITrendDataset {
  version: string;
  season: string;
  currentSeasons: string[];
  dimensions: ITrendDimensions;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const trendElementSchema = new Schema<ITrendElement>(
  {
    label: { type: String, required: true },
    weight: { type: Number, required: true, min: 0, max: 1 },
  },
  { _id: false },
);

const trendDimensionsSchema = new Schema<ITrendDimensions>(
  {
    styles: { type: [trendElementSchema], default: [] },
    colors: { type: [trendElementSchema], default: [] },
    garmentTypes: { type: [trendElementSchema], default: [] },
    fabrics: { type: [trendElementSchema], default: [] },
    patterns: { type: [trendElementSchema], default: [] },
    occasions: { type: [trendElementSchema], default: [] },
  },
  { _id: false },
);

const trendDatasetSchema = new Schema<ITrendDataset>(
  {
    version: { type: String, required: true, unique: true },
    season: { type: String, required: true },
    currentSeasons: { type: [String], default: [] },
    dimensions: { type: trendDimensionsSchema, required: true },
    // Exactly one dataset is active at a time; the service enforces this on seed/activate.
    isActive: { type: Boolean, default: false },
  },
  { timestamps: true },
);

trendDatasetSchema.index({ isActive: 1 });

export type TrendDatasetDocument = HydratedDocument<ITrendDataset>;
export const TrendDatasetModel = model<ITrendDataset>('TrendDataset', trendDatasetSchema);
