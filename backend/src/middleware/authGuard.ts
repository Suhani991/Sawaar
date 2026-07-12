import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '@sawaar/shared';
import { verifyAccessToken } from '@utils/jwt';
import { ApiError } from '@utils/ApiError';

const BEARER_PREFIX = 'Bearer ';

/**
 * Authentication middleware — verifies the access token only (no DB lookup),
 * the standard stateless-JWT pattern. Sets req.user to { id, role } from the
 * token payload; downstream code that needs fresh user data (e.g. GET /auth/me)
 * fetches it explicitly via UserService. A suspended user's already-issued
 * access token stays valid until it expires (≤15 min) — an accepted trade-off,
 * documented in docs/BACKEND_SPEC.md § 6.
 */
export function authGuard(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header?.startsWith(BEARER_PREFIX)) {
    next(ApiError.unauthorized('Missing or malformed Authorization header'));
    return;
  }

  const token = header.slice(BEARER_PREFIX.length);

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role as UserRole };
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired access token'));
  }
}
