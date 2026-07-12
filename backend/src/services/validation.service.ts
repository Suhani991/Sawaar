import type { Types } from 'mongoose';
import { ApiError } from '@utils/ApiError';

/**
 * Shared ownership/visibility checks reused by Profile/Portfolio/Media
 * services, kept as pure functions here rather than duplicated inline in
 * each service — see docs/BACKEND_SPEC.md § 6: ownership is a service-layer
 * concern, not middleware, since the owner field differs per resource.
 */
export function assertOwnership(
  resourceOwnerId: Types.ObjectId | string,
  requestingUserId: string,
  message = 'You do not have permission to modify this resource',
): void {
  if (resourceOwnerId.toString() !== requestingUserId) {
    throw ApiError.forbidden(message);
  }
}

/**
 * For read access to a visibility-gated resource: unlike assertOwnership, a
 * non-owner gets "not found" rather than "forbidden" so a private/draft
 * project's existence isn't confirmed to strangers.
 */
export function assertVisible(
  isPublic: boolean,
  resourceOwnerId: Types.ObjectId | string,
  requestingUserId: string | undefined,
  notFoundMessage = 'Resource not found',
): void {
  if (isPublic) {
    return;
  }
  if (requestingUserId && resourceOwnerId.toString() === requestingUserId) {
    return;
  }
  throw ApiError.notFound(notFoundMessage);
}
