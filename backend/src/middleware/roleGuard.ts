import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '@sawaar/shared';
import { ApiError } from '@utils/ApiError';

/**
 * Authorization middleware — coarse role-membership check ("is this role
 * allowed at all"). Must run after authGuard, since it depends on req.user.
 * Finer-grained capability checks use permissionGuard instead; ownership
 * checks (e.g. "owner recruiter") are a service-layer concern, not a
 * middleware concern, since the owner field differs per resource.
 */
export function roleGuard(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(ApiError.unauthorized('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(ApiError.forbidden('You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
