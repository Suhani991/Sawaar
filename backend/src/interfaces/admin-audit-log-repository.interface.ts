import type { Types } from 'mongoose';
import type { AdminAuditLogDocument, AuditAction, AuditEntityType } from '@models/admin-audit-log.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreateAuditLogInput {
  adminId: Types.ObjectId;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: Types.ObjectId | null;
  previousValue?: unknown;
  newValue?: unknown;
  ipAddress: string | null;
}

export interface AuditLogFilters {
  adminId?: string;
  action?: AuditAction;
  entityType?: AuditEntityType;
  entityId?: string;
}

export interface IAdminAuditLogRepository {
  create(input: CreateAuditLogInput): Promise<AdminAuditLogDocument>;
  /** The global audit-log viewer, newest first, optionally filtered. */
  list(
    filters: AuditLogFilters,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<AdminAuditLogDocument[]>;
}
