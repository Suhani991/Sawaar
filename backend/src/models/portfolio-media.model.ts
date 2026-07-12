import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per docs/BACKEND_SPEC.md § 1.4. `aiAnalysisId`/`aiStatus` are the AI
 * foundation this sprint's brief refers to — populated by StyleSense in
 * Epic 4, not here. `aiStatus` defaults to 'not_applicable' for videos since
 * StyleSense's input is specifically a portfolio image (§ 10.2).
 */
export type MediaType = 'image' | 'video';
export type MediaAiStatus = 'pending' | 'analyzed' | 'failed' | 'not_applicable';

export interface IPortfolioMedia {
  projectId: Types.ObjectId;
  ownerId: Types.ObjectId;
  type: MediaType;
  url: string;
  publicId: string;
  thumbnailUrl: string | null;
  order: number;
  width: number | null;
  height: number | null;
  duration: number | null;
  bytes: number | null;
  format: string | null;
  aiAnalysisId: Types.ObjectId | null;
  aiStatus: MediaAiStatus;
  createdAt: Date;
  updatedAt: Date;
}

const portfolioMediaSchema = new Schema<IPortfolioMedia>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'PortfolioProject',
      required: true,
    },
    ownerId: {
      // Denormalized from the parent project so ownership can be checked
      // with a single document read, no populate — see docs/BACKEND_SPEC.md § 1.4.
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['image', 'video'],
      required: true,
    },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    thumbnailUrl: { type: String, default: null },
    order: { type: Number, default: 0, min: 0 },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    duration: { type: Number, default: null },
    bytes: { type: Number, default: null },
    format: { type: String, default: null },
    aiAnalysisId: {
      type: Schema.Types.ObjectId,
      ref: 'AIImageAnalysis',
      default: null,
    },
    aiStatus: {
      type: String,
      enum: ['pending', 'analyzed', 'failed', 'not_applicable'],
      default: 'pending',
    },
  },
  { timestamps: true },
);

portfolioMediaSchema.index({ projectId: 1, order: 1 });
portfolioMediaSchema.index({ ownerId: 1 });
portfolioMediaSchema.index({ aiStatus: 1 });

export type PortfolioMediaDocument = HydratedDocument<IPortfolioMedia>;
export const PortfolioMediaModel = model<IPortfolioMedia>('PortfolioMedia', portfolioMediaSchema);
