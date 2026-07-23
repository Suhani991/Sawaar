import { UserRole } from '@sawaar/shared';

/**
 * Coarse role membership (roleGuard) answers "is this role allowed at all".
 * This map answers the finer-grained "what is this role actually allowed to do" —
 * consumed by permissionGuard and surfaced to the client via GET /auth/me so the
 * frontend can conditionally render UI without hardcoding role checks itself.
 */
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  [UserRole.DESIGNER]: [
    'profile:edit:own',
    'portfolio:create',
    'portfolio:edit:own',
    'portfolio:delete:own',
    'post:create',
    'job:apply',
    'job:save',
    'collaboration:create',
    'message:send',
  ],
  [UserRole.RECRUITER]: [
    'profile:edit:own',
    'job:create',
    'job:edit:own',
    'job:delete:own',
    'application:review:own',
    'message:send',
  ],
  /**
   * Sprint 16 (Admin Panel) — deliberately NOT a wildcard. Admin covers
   * day-to-day moderation/operations; the handful of irreversible or
   * system-level actions (deleting an account, assigning admin/super_admin
   * roles, changing platform configuration) are reserved for SUPER_ADMIN
   * below. Nothing outside this sprint depended on ADMIN's old wildcard —
   * every prior ADMIN-gated route used the coarser `roleGuard`, not
   * `permissionGuard`.
   */
  [UserRole.ADMIN]: [
    'admin:dashboard:view',
    'admin:users:view',
    'admin:users:manage',
    'admin:content:moderate',
    'admin:jobs:moderate',
    'admin:reports:manage',
    'admin:ai:monitor',
    'admin:audit:view',
  ],
  [UserRole.SUPER_ADMIN]: ['*'],
};

export function getPermissionsForRole(role: UserRole): string[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function roleHasPermission(role: UserRole, permission: string): boolean {
  const granted = getPermissionsForRole(role);
  return granted.includes('*') || granted.includes(permission);
}
