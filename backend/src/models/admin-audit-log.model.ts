import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Append-only, single-writer (AuditService.record — see audit.service.ts)
 * security trail of every admin action. Distinct from `ModerationAction`
 * (moderation.model — the richer, domain-specific record for the moderation
 * queue UI): this collection exists so "what did any admin do, ever" is
 * always answerable from one place, regardless of which admin service
 * performed the action.
 */
export type AuditAction =
  | 'admin_login'
  | 'user_suspended'
  | 'user_reactivated'
  | 'user_deleted'
  | 'user_role_changed'
  | 'user_password_reset'
  | 'user_verification_changed'
  | 'content_hidden'
  | 'content_removed'
  | 'content_restored'
  | 'report_resolved'
  | 'report_dismissed'
  | 'job_status_changed'
  | 'platform_config_changed'
  | 'ai_feature_toggled';

export type AuditEntityType =
  | 'user'
  | 'post'
  | 'comment'
  | 'portfolioProject'
  | 'collaboration'
  | 'job'
  | 'report'
  | 'platformConfiguration';

export interface IAdminAuditLog {
  adminId: Types.ObjectId;
  action: AuditAction;
  entityType: AuditEntityType;
  /** Null only for actions with no single target document (e.g. `admin_login`). */
  entityId: Types.ObjectId | null;
  previousValue: unknown;
  newValue: unknown;
  ipAddress: string | null;
  createdAt: Date;
}

const adminAuditLogSchema = new Schema<IAdminAuditLog>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      enum: [
        'admin_login',
        'user_suspended',
        'user_reactivated',
        'user_deleted',
        'user_role_changed',
        'user_password_reset',
        'user_verification_changed',
        'content_hidden',
        'content_removed',
        'content_restored',
        'report_resolved',
        'report_dismissed',
        'job_status_changed',
        'platform_config_changed',
        'ai_feature_toggled',
      ],
      required: true,
    },
    entityType: {
      type: String,
      enum: ['user', 'post', 'comment', 'portfolioProject', 'collaboration', 'job', 'report', 'platformConfiguration'],
      required: true,
    },
    entityId: { type: Schema.Types.ObjectId, default: null },
    previousValue: { type: Schema.Types.Mixed, default: null },
    newValue: { type: Schema.Types.Mixed, default: null },
    ipAddress: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

adminAuditLogSchema.index({ createdAt: -1 }); // the global audit-log viewer, newest first
adminAuditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 }); // "history for this entity"
adminAuditLogSchema.index({ adminId: 1, createdAt: -1 }); // "this admin's actions"

export type AdminAuditLogDocument = HydratedDocument<IAdminAuditLog>;
export const AdminAuditLogModel = model<IAdminAuditLog>('AdminAuditLog', adminAuditLogSchema);
