import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '@sawaar/shared';
import { verifyAccessToken } from '@utils/jwt';

const BEARER_PREFIX = 'Bearer ';

/**
 * Like authGuard, but never rejects — used by endpoints that are public but
 * behave differently for the resource's owner (e.g. viewing a private/draft
 * portfolio project). A missing or invalid token simply leaves req.user
 * unset rather than erroring; this is the one place an invalid token is
 * treated as "anonymous" instead of "unauthorized", since the endpoint works
 * fine either way.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (header?.startsWith(BEARER_PREFIX)) {
    const token = header.slice(BEARER_PREFIX.length);
    try {
      const payload = verifyAccessToken(token);
      req.user = { id: payload.sub, role: payload.role as UserRole };
    } catch {
      // Invalid/expired token on an optional-auth route — proceed as anonymous.
    }
  }

  next();
}
