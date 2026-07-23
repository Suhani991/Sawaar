import { AdminAuditLogModel, type AdminAuditLogDocument } from '@models/admin-audit-log.model';
import type {
  AuditLogFilters,
  CreateAuditLogInput,
  IAdminAuditLogRepository,
} from '@interfaces/admin-audit-log-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

export class AdminAuditLogRepository implements IAdminAuditLogRepository {
  async create(input: CreateAuditLogInput): Promise<AdminAuditLogDocument> {
    return AdminAuditLogModel.create(input);
  }

  async list(
    filters: AuditLogFilters,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<AdminAuditLogDocument[]> {
    const query: Record<string, unknown> = { ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)) };
    if (filters.adminId) {
      query.adminId = filters.adminId;
    }
    if (filters.action) {
      query.action = filters.action;
    }
    if (filters.entityType) {
      query.entityType = filters.entityType;
    }
    if (filters.entityId) {
      query.entityId = filters.entityId;
    }
    return AdminAuditLogModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }
}

export const adminAuditLogRepository = new AdminAuditLogRepository();
