import type { AdminAuditLogDocument, AuditAction, AuditEntityType } from '@models/admin-audit-log.model';
import type {
  AuditLogFilters,
  CreateAuditLogInput,
  IAdminAuditLogRepository,
} from '@interfaces/admin-audit-log-repository.interface';
import { adminAuditLogRepository } from '@repositories/admin-audit-log.repository';
import { buildCursorPage, normalizeCursorPagination } from '@utils/cursor-pagination';
import type { CursorPaginatedResult } from '@sawaar/shared';

export interface AuditLogDto {
  id: string;
  adminId: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string | null;
  previousValue: unknown;
  newValue: unknown;
  ipAddress: string | null;
  createdAt: Date;
}

function toDto(row: AdminAuditLogDocument): AuditLogDto {
  return {
    id: row.id as string,
    adminId: row.adminId.toString(),
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId?.toString() ?? null,
    previousValue: row.previousValue,
    newValue: row.newValue,
    ipAddress: row.ipAddress,
    createdAt: row.createdAt,
  };
}

export interface AuditLogQuery extends AuditLogFilters {
  cursor?: string;
  limit?: number;
}

/**
 * The single writer of `AdminAuditLog` — every other admin service calls
 * `record(...)` rather than constructing the model itself, so there is no
 * route anywhere that can add a sensitive admin action without it being
 * logged. Read-side (`list`) backs the Audit Log Viewer.
 */
export class AuditService {
  constructor(private readonly auditLogRepo: IAdminAuditLogRepository = adminAuditLogRepository) {}

  async record(input: CreateAuditLogInput): Promise<void> {
    await this.auditLogRepo.create(input);
  }

  async list(query: AuditLogQuery): Promise<CursorPaginatedResult<AuditLogDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.auditLogRepo.list(
      { adminId: query.adminId, action: query.action, entityType: query.entityType, entityId: query.entityId },
      cursor,
      limit + 1,
    );
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );
    return {
      items: page.items.map(toDto),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    };
  }
}

export const auditService = new AuditService();
