import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per docs/BACKEND_SPEC.md § 1.16. Only creation is in scope this sprint (the
 * "Report Post" engagement action); the admin resolution queue is Epic 12 and
 * unbuilt — same documented-gap pattern used for recruiter feedback (Epic 9)
 * and notification fan-out (this sprint's mentions).
 */
export type ReportTargetType = 'user' | 'post' | 'portfolioProject' | 'job' | 'comment';
export type ReportReason = 'spam' | 'harassment' | 'inappropriate_content' | 'fake_profile' | 'other';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface IReport {
  reporterId: Types.ObjectId;
  targetType: ReportTargetType;
  targetId: Types.ObjectId;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  resolvedBy: Types.ObjectId | null;
  resolutionNote: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: {
      type: String,
      enum: ['user', 'post', 'portfolioProject', 'job', 'comment'],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true },
    reason: {
      type: String,
      enum: ['spam', 'harassment', 'inappropriate_content', 'fake_profile', 'other'],
      required: true,
    },
    details: { type: String, maxlength: 1000, default: null },
    status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    resolutionNote: { type: String, default: null },
  },
  { timestamps: true },
);

reportSchema.index({ status: 1, createdAt: -1 }); // admin queue, oldest-open-first
reportSchema.index({ targetType: 1, targetId: 1 }); // repeat-offender detection

export type ReportDocument = HydratedDocument<IReport>;
export const ReportModel = model<IReport>('Report', reportSchema);
