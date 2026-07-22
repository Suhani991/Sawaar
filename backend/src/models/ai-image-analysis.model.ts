import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * StyleSense AI (Epic 4). One document per PortfolioMedia image — `mediaId`
 * is unique so re-analysis (retry, or a replaced asset) updates the same
 * record in place rather than accumulating history. `projectId`/`ownerId`
 * are denormalized from the media so listing/searching by project or owner
 * never needs a join back through PortfolioMedia.
 */
export type AnalysisStatus = 'pending' | 'completed' | 'failed';

export interface IAIImageAnalysis {
  mediaId: Types.ObjectId;
  projectId: Types.ObjectId;
  ownerId: Types.ObjectId;
  provider: string;
  status: AnalysisStatus;
  garmentType: string | null;
  style: string | null;
  colorPalette: string[];
  primaryColor: string | null;
  secondaryColors: string[];
  fabric: string | null;
  pattern: string | null;
  fit: string | null;
  sleeveType: string | null;
  neckline: string | null;
  occasion: string | null;
  season: string | null;
  genderCategory: string | null;
  fashionCategory: string | null;
  keywords: string[];
  confidenceScore: number | null;
  summary: string | null;
  errorMessage: string | null;
  retryCount: number;
  analyzedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const aiImageAnalysisSchema = new Schema<IAIImageAnalysis>(
  {
    mediaId: {
      type: Schema.Types.ObjectId,
      ref: 'PortfolioMedia',
      required: true,
      unique: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'PortfolioProject',
      required: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    provider: { type: String, required: true, default: 'gemini' },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    garmentType: { type: String, default: null, maxlength: 100 },
    style: { type: String, default: null, maxlength: 100 },
    colorPalette: { type: [String], default: [] },
    primaryColor: { type: String, default: null, maxlength: 50 },
    secondaryColors: { type: [String], default: [] },
    fabric: { type: String, default: null, maxlength: 100 },
    pattern: { type: String, default: null, maxlength: 100 },
    fit: { type: String, default: null, maxlength: 100 },
    sleeveType: { type: String, default: null, maxlength: 100 },
    neckline: { type: String, default: null, maxlength: 100 },
    occasion: { type: String, default: null, maxlength: 100 },
    season: { type: String, default: null, maxlength: 50 },
    genderCategory: { type: String, default: null, maxlength: 50 },
    fashionCategory: { type: String, default: null, maxlength: 100 },
    keywords: { type: [String], default: [] },
    confidenceScore: { type: Number, min: 0, max: 100, default: null },
    summary: { type: String, default: null, maxlength: 500 },
    errorMessage: { type: String, default: null },
    retryCount: { type: Number, default: 0, min: 0 },
    analyzedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

aiImageAnalysisSchema.index({ projectId: 1 });
// Compound, not two single-field indexes: TrendPulse's hot path
// (findCompletedByOwner) filters on BOTH ownerId and status, and this index's
// {ownerId} prefix still serves any owner-only query — so a separate
// { ownerId: 1 } would be redundant write cost for no read benefit.
aiImageAnalysisSchema.index({ ownerId: 1, status: 1 });
aiImageAnalysisSchema.index({ status: 1 });
aiImageAnalysisSchema.index({ garmentType: 1 });
aiImageAnalysisSchema.index({ style: 1 });
aiImageAnalysisSchema.index({ fabric: 1 });
aiImageAnalysisSchema.index({ occasion: 1 });
aiImageAnalysisSchema.index({ season: 1 });
aiImageAnalysisSchema.index({ keywords: 1 });
// Sprint 14 (Smart Search) additions.
aiImageAnalysisSchema.index({ pattern: 1 });
aiImageAnalysisSchema.index({ fashionCategory: 1 });
aiImageAnalysisSchema.index({ colorPalette: 1 });

export type AIImageAnalysisDocument = HydratedDocument<IAIImageAnalysis>;
export const AIImageAnalysisModel = model<IAIImageAnalysis>(
  'AIImageAnalysis',
  aiImageAnalysisSchema,
);
