import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '@utils/ApiError';
import { roleHasPermission } from '@utils/permissions';

/**
 * Authorization middleware — fine-grained capability check, distinct from
 * roleGuard's coarse role-membership check. Use this when an action maps to
 * a specific permission string (see utils/permissions.ts) rather than "any
 * recruiter"/"any designer". Must run after authGuard.
 */
export function permissionGuard(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user) {
      next(ApiError.unauthorized('Authentication required'));
      return;
    }

    const hasAll = requiredPermissions.every((permission) =>
      roleHasPermission(user.role, permission),
    );

    if (!hasAll) {
      next(ApiError.forbidden('You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
