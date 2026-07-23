import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { AuditService } from '@services/admin/audit.service';
import { createMockAuditLogRepo, makeAuditLog } from '@services/admin/test-mocks';

describe('AuditService.record', () => {
  it('writes exactly what it was given to the audit log repository', async () => {
    const auditLogRepo = createMockAuditLogRepo();
    const service = new AuditService(auditLogRepo);

    const input = {
      adminId: new Types.ObjectId(),
      action: 'user_suspended' as const,
      entityType: 'user' as const,
      entityId: new Types.ObjectId(),
      previousValue: { isSuspended: false },
      newValue: { isSuspended: true },
      ipAddress: '10.0.0.1',
    };
    await service.record(input);

    expect(auditLogRepo.create).toHaveBeenCalledWith(input);
  });
});

describe('AuditService.list', () => {
  it('maps rows to DTOs and forwards status filters', async () => {
    const row = makeAuditLog({ action: 'user_deleted', ipAddress: '1.2.3.4' });
    const auditLogRepo = createMockAuditLogRepo({ list: vi.fn().mockResolvedValue([row]) });
    const service = new AuditService(auditLogRepo);

    const result = await service.list({ action: 'user_deleted' });

    expect(auditLogRepo.list).toHaveBeenCalledWith(
      { adminId: undefined, action: 'user_deleted', entityType: undefined, entityId: undefined },
      null,
      21,
    );
    expect(result.items[0]).toMatchObject({ id: row.id, action: 'user_deleted', ipAddress: '1.2.3.4' });
    expect(result.hasMore).toBe(false);
  });
});
