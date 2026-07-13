import type { Request } from 'express';
import { ApiError } from '@utils/ApiError';

/**
 * The authenticated user's id, or a 401.
 *
 * authGuard already rejects unauthenticated requests before a controller runs,
 * so in practice this never throws on a guarded route — it exists to turn
 * `req.user?: JwtUser` into a plain `string` without an unsafe non-null
 * assertion, and to fail closed if a route is ever wired without the guard.
 *
 * Shared by every controller rather than redefined in each (it was copied
 * verbatim across seven of them before this).
 */
export function requireUserId(req: Request): string {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  return req.user.id;
}
