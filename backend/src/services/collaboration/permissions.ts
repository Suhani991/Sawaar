import type { ICollaborationMemberRepository } from '@interfaces/collaboration-member-repository.interface';
import type { CollaborationMemberDocument } from '@models/collaboration-member.model';
import { MANAGER_ROLES } from '@models/collaboration-member.model';
import { ApiError } from '@utils/ApiError';

/**
 * Shared per-project permission checks — reused by CollaborationService,
 * CollaborationInvitationService, and TaskService so "is this user allowed
 * to manage this project" is never duplicated three times. Keyed off
 * `CollaborationMember.role`, a different axis than the global `ROLE_PERMISSIONS`
 * registry (account-wide DESIGNER/RECRUITER/ADMIN) — see collaboration.model.ts.
 */
export async function assertCanManageCollaboration(
  memberRepo: ICollaborationMemberRepository,
  collaborationId: string,
  ownerId: string,
  userId: string,
  message = 'Only the project owner or a co-owner can do this',
): Promise<void> {
  if (ownerId === userId) {
    return;
  }
  const membership = await memberRepo.findByCollaborationAndUser(collaborationId, userId);
  if (membership && MANAGER_ROLES.includes(membership.role)) {
    return;
  }
  throw ApiError.forbidden(message);
}

/** 404s (not 403) for a non-member — never confirms a private project's existence to a stranger. */
export async function requireMembership(
  memberRepo: ICollaborationMemberRepository,
  collaborationId: string,
  ownerId: string,
  userId: string,
): Promise<CollaborationMemberDocument | 'owner'> {
  if (ownerId === userId) {
    return 'owner';
  }
  const membership = await memberRepo.findByCollaborationAndUser(collaborationId, userId);
  if (!membership) {
    throw ApiError.notFound('Collaboration not found');
  }
  return membership;
}
