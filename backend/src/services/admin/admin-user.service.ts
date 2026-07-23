import { Types } from 'mongoose';
import { UserRole } from '@sawaar/shared';
import type { UserDocument } from '@models/user.model';
import type { AdminUserFilters, IUserRepository } from '@interfaces/user-repository.interface';
import type { IModerationActionRepository } from '@interfaces/moderation-action-repository.interface';
import { userRepository } from '@repositories/user.repository';
import { moderationActionRepository } from '@repositories/moderation-action.repository';
import { authService, type AuthService } from '@services/auth.service';
import { auditService, type AuditService } from '@services/admin/audit.service';
import type { NormalizedPagination } from '@utils/pagination';
import { ApiError } from '@utils/ApiError';
import type { PaginatedResult } from '@sawaar/shared';

const ELEVATED_ROLES: UserRole[] = [UserRole.ADMIN, UserRole.SUPER_ADMIN];

export interface AdminUserDto {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  isSuspended: boolean;
  suspendedReason: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface AdminUserActivityDto extends AdminUserDto {
  moderationHistory: Array<{ action: string; note: string | null; createdAt: Date }>;
}

function toDto(user: UserDocument): AdminUserDto {
  return {
    id: user.id as string,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    isSuspended: user.isSuspended,
    suspendedReason: user.suspendedReason,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

export interface AdminActionContext {
  adminId: string;
  adminRole: UserRole;
  ipAddress: string | null;
}

/**
 * The admin's only path to touching a User document — wraps
 * `IUserRepository` (never lets a controller import it directly) and calls
 * `AuditService.record` after every write. Never sets a password directly:
 * "Reset Passwords" re-triggers `AuthService.forgotPassword`'s existing
 * email flow instead, so an admin never sees or chooses a user's password.
 */
export class AdminUserService {
  constructor(
    private readonly userRepo: IUserRepository = userRepository,
    private readonly moderationActionRepo: IModerationActionRepository = moderationActionRepository,
    private readonly authSvc: AuthService = authService,
    private readonly auditSvc: AuditService = auditService,
  ) {}

  async listUsers(
    filters: AdminUserFilters,
    pagination: NormalizedPagination,
  ): Promise<PaginatedResult<AdminUserDto>> {
    const { items, totalItems } = await this.userRepo.listAdmin(filters, pagination);
    return {
      items: items.map(toDto),
      totalItems,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(totalItems / pagination.limit)),
    };
  }

  async getUserActivity(userId: string): Promise<AdminUserActivityDto> {
    const user = await this.requireUser(userId);
    const history = await this.moderationActionRepo.listByTarget('user', userId);
    return {
      ...toDto(user),
      moderationHistory: history.map((row) => ({ action: row.action, note: row.note, createdAt: row.createdAt })),
    };
  }

  async suspendUser(ctx: AdminActionContext, userId: string, reason: string | null): Promise<AdminUserDto> {
    const target = await this.requireUser(userId);
    this.assertCanManage(ctx, target);

    const updated = await this.userRepo.setSuspended(userId, true, reason);
    if (!updated) {
      throw ApiError.notFound('User not found');
    }

    await this.moderationActionRepo.create({
      moderatorId: new Types.ObjectId(ctx.adminId),
      targetType: 'user',
      targetId: new Types.ObjectId(userId),
      action: 'suspend_user',
      note: reason ?? undefined,
    });
    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: 'user_suspended',
      entityType: 'user',
      entityId: new Types.ObjectId(userId),
      previousValue: { isSuspended: target.isSuspended },
      newValue: { isSuspended: true, reason },
      ipAddress: ctx.ipAddress,
    });

    return toDto(updated);
  }

  async reactivateUser(ctx: AdminActionContext, userId: string): Promise<AdminUserDto> {
    const target = await this.requireUser(userId);
    this.assertCanManage(ctx, target);

    const updated = await this.userRepo.setSuspended(userId, false, null);
    if (!updated) {
      throw ApiError.notFound('User not found');
    }

    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: 'user_reactivated',
      entityType: 'user',
      entityId: new Types.ObjectId(userId),
      previousValue: { isSuspended: target.isSuspended, reason: target.suspendedReason },
      newValue: { isSuspended: false },
      ipAddress: ctx.ipAddress,
    });

    return toDto(updated);
  }

  async setVerified(ctx: AdminActionContext, userId: string, isVerified: boolean): Promise<AdminUserDto> {
    const target = await this.requireUser(userId);
    this.assertCanManage(ctx, target);

    const updated = await this.userRepo.setVerified(userId, isVerified);
    if (!updated) {
      throw ApiError.notFound('User not found');
    }

    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: 'user_verification_changed',
      entityType: 'user',
      entityId: new Types.ObjectId(userId),
      previousValue: { isVerified: target.isVerified },
      newValue: { isVerified },
      ipAddress: ctx.ipAddress,
    });

    return toDto(updated);
  }

  /** SUPER_ADMIN only — enforced at the route with roleGuard, re-asserted here for defense in depth. */
  async assignRole(ctx: AdminActionContext, userId: string, role: UserRole): Promise<AdminUserDto> {
    if (ctx.adminRole !== UserRole.SUPER_ADMIN) {
      throw ApiError.forbidden('Only a super admin can change account roles');
    }
    const target = await this.requireUser(userId);

    const updated = await this.userRepo.setRole(userId, role);
    if (!updated) {
      throw ApiError.notFound('User not found');
    }

    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: 'user_role_changed',
      entityType: 'user',
      entityId: new Types.ObjectId(userId),
      previousValue: { role: target.role },
      newValue: { role },
      ipAddress: ctx.ipAddress,
    });

    return toDto(updated);
  }

  /** SUPER_ADMIN only. Hard-deletes the account only — cascading cleanup of the user's own
   *  posts/jobs/comments/etc. is a documented gap for this sprint (same "additive over invasive"
   *  scope call as every other sprint's deferred cascade work). */
  async deleteUser(ctx: AdminActionContext, userId: string): Promise<void> {
    if (ctx.adminRole !== UserRole.SUPER_ADMIN) {
      throw ApiError.forbidden('Only a super admin can delete accounts');
    }
    const target = await this.requireUser(userId);
    if (ELEVATED_ROLES.includes(target.role) && target.id !== ctx.adminId) {
      throw ApiError.forbidden('Cannot delete another admin account');
    }

    await this.userRepo.deleteById(userId);

    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: 'user_deleted',
      entityType: 'user',
      entityId: new Types.ObjectId(userId),
      previousValue: toDto(target),
      newValue: null,
      ipAddress: ctx.ipAddress,
    });
  }

  /** Re-triggers the existing forgot-password email flow — the admin never sees or sets a raw password. */
  async resetPassword(ctx: AdminActionContext, userId: string): Promise<void> {
    const target = await this.requireUser(userId);
    await this.authSvc.forgotPassword(target.email);

    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: 'user_password_reset',
      entityType: 'user',
      entityId: new Types.ObjectId(userId),
      previousValue: null,
      newValue: null,
      ipAddress: ctx.ipAddress,
    });
  }

  private async requireUser(userId: string): Promise<UserDocument> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return user;
  }

  /** A plain ADMIN may only manage designer/recruiter accounts — never another admin's. */
  private assertCanManage(ctx: AdminActionContext, target: UserDocument): void {
    if (ctx.adminRole !== UserRole.SUPER_ADMIN && ELEVATED_ROLES.includes(target.role)) {
      throw ApiError.forbidden('Only a super admin can manage another admin account');
    }
  }
}

export const adminUserService = new AdminUserService();
