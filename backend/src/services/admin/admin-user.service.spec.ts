import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { UserRole } from '@sawaar/shared';
import { AdminUserService, type AdminActionContext } from '@services/admin/admin-user.service';
import { createMockUserRepo, createMockModerationActionRepo, makeUser } from '@services/admin/test-mocks';
import type { AuthService } from '@services/auth.service';
import type { AuditService } from '@services/admin/audit.service';

function fakeAuthService(overrides: Partial<{ forgotPassword: unknown }> = {}): AuthService {
  return {
    forgotPassword: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as AuthService;
}

function fakeAuditService(): AuditService {
  return { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
}

const SUPER_ADMIN_CTX: AdminActionContext = {
  adminId: new Types.ObjectId().toString(),
  adminRole: UserRole.SUPER_ADMIN,
  ipAddress: '127.0.0.1',
};
const ADMIN_CTX: AdminActionContext = {
  adminId: new Types.ObjectId().toString(),
  adminRole: UserRole.ADMIN,
  ipAddress: '127.0.0.1',
};

describe('AdminUserService.suspendUser', () => {
  it('suspends a designer/recruiter account and records both a moderation action and an audit log', async () => {
    const target = makeUser({ role: UserRole.DESIGNER, isSuspended: false });
    const userRepo = createMockUserRepo({
      findById: vi.fn().mockResolvedValue(target),
      setSuspended: vi.fn().mockResolvedValue(makeUser({ ...target, isSuspended: true } as never)),
    });
    const moderationActionRepo = createMockModerationActionRepo();
    const auditSvc = fakeAuditService();
    const service = new AdminUserService(userRepo, moderationActionRepo, fakeAuthService(), auditSvc);

    await service.suspendUser(ADMIN_CTX, target.id as string, 'spamming');

    expect(userRepo.setSuspended).toHaveBeenCalledWith(target.id, true, 'spamming');
    expect(moderationActionRepo.create).toHaveBeenCalledOnce();
    expect(auditSvc.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'user_suspended' }),
    );
  });

  it('rejects a plain ADMIN suspending another admin account', async () => {
    const target = makeUser({ role: UserRole.ADMIN });
    const userRepo = createMockUserRepo({ findById: vi.fn().mockResolvedValue(target) });
    const service = new AdminUserService(userRepo, createMockModerationActionRepo(), fakeAuthService(), fakeAuditService());

    await expect(service.suspendUser(ADMIN_CTX, target.id as string, null)).rejects.toMatchObject({
      statusCode: 403,
    });
    expect(userRepo.setSuspended).not.toHaveBeenCalled();
  });

  it('allows a SUPER_ADMIN to suspend another admin account', async () => {
    const target = makeUser({ role: UserRole.ADMIN });
    const userRepo = createMockUserRepo({
      findById: vi.fn().mockResolvedValue(target),
      setSuspended: vi.fn().mockResolvedValue(target),
    });
    const service = new AdminUserService(userRepo, createMockModerationActionRepo(), fakeAuthService(), fakeAuditService());

    await expect(service.suspendUser(SUPER_ADMIN_CTX, target.id as string, null)).resolves.toBeDefined();
  });
});

describe('AdminUserService.assignRole / deleteUser (SUPER_ADMIN only)', () => {
  it('rejects a plain ADMIN attempting to change a role', async () => {
    const userRepo = createMockUserRepo();
    const service = new AdminUserService(userRepo, createMockModerationActionRepo(), fakeAuthService(), fakeAuditService());

    await expect(
      service.assignRole(ADMIN_CTX, new Types.ObjectId().toString(), UserRole.RECRUITER),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rejects a plain ADMIN attempting to delete an account', async () => {
    const userRepo = createMockUserRepo();
    const service = new AdminUserService(userRepo, createMockModerationActionRepo(), fakeAuthService(), fakeAuditService());

    await expect(service.deleteUser(ADMIN_CTX, new Types.ObjectId().toString())).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('lets a SUPER_ADMIN change a role and records the audit log', async () => {
    const target = makeUser({ role: UserRole.DESIGNER });
    const userRepo = createMockUserRepo({
      findById: vi.fn().mockResolvedValue(target),
      setRole: vi.fn().mockResolvedValue(makeUser({ ...target, role: UserRole.RECRUITER } as never)),
    });
    const auditSvc = fakeAuditService();
    const service = new AdminUserService(userRepo, createMockModerationActionRepo(), fakeAuthService(), auditSvc);

    const result = await service.assignRole(SUPER_ADMIN_CTX, target.id as string, UserRole.RECRUITER);

    expect(result.role).toBe(UserRole.RECRUITER);
    expect(auditSvc.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'user_role_changed' }));
  });

  it('rejects deleting another admin account even as SUPER_ADMIN, unless it is their own', async () => {
    const target = makeUser({ role: UserRole.ADMIN });
    const userRepo = createMockUserRepo({ findById: vi.fn().mockResolvedValue(target) });
    const service = new AdminUserService(userRepo, createMockModerationActionRepo(), fakeAuthService(), fakeAuditService());

    await expect(service.deleteUser(SUPER_ADMIN_CTX, target.id as string)).rejects.toMatchObject({
      statusCode: 403,
    });
  });
});

describe('AdminUserService.resetPassword', () => {
  it('re-triggers the existing forgot-password email flow rather than setting a password directly', async () => {
    const target = makeUser({ email: 'ada@example.com' });
    const userRepo = createMockUserRepo({ findById: vi.fn().mockResolvedValue(target) });
    const authSvc = fakeAuthService();
    const service = new AdminUserService(userRepo, createMockModerationActionRepo(), authSvc, fakeAuditService());

    await service.resetPassword(ADMIN_CTX, target.id as string);

    expect(authSvc.forgotPassword).toHaveBeenCalledWith('ada@example.com');
  });
});

describe('AdminUserService.listUsers', () => {
  it('shapes the repository result into a PaginatedResult', async () => {
    const target = makeUser();
    const userRepo = createMockUserRepo({
      listAdmin: vi.fn().mockResolvedValue({ items: [target], totalItems: 1 }),
    });
    const service = new AdminUserService(userRepo, createMockModerationActionRepo(), fakeAuthService(), fakeAuditService());

    const result = await service.listUsers({}, { page: 1, limit: 20, skip: 0 });

    expect(result).toMatchObject({ totalItems: 1, page: 1, limit: 20, totalPages: 1 });
    expect(result.items[0].id).toBe(target.id);
  });
});
