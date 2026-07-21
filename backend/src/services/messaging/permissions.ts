import {
  GROUP_MANAGER_ROLES,
  type ConversationMemberDocument,
} from '@models/conversation-member.model';
import type { IConversationMemberRepository } from '@interfaces/conversation-member-repository.interface';
import { ApiError } from '@utils/ApiError';

/**
 * The messaging equivalent of Collaboration's `requireMembership` — every
 * conversation-scoped read/write (REST and socket) runs through this. Returns
 * the caller's active membership row (needed for role checks), or a 404 that
 * deliberately does NOT distinguish "conversation doesn't exist" from "you're
 * not in it", so membership can't be probed.
 */
export async function requireActiveMembership(
  memberRepo: IConversationMemberRepository,
  conversationId: string,
  userId: string,
): Promise<ConversationMemberDocument> {
  const member = await memberRepo.findByConversationAndUser(conversationId, userId);
  if (!member || member.leftAt) {
    throw ApiError.notFound('Conversation not found');
  }
  return member;
}

/** Group management (rename, add/remove members, transfer ownership) is owner/admin only. */
export function assertGroupManager(member: ConversationMemberDocument, message?: string): void {
  if (!GROUP_MANAGER_ROLES.includes(member.role)) {
    throw ApiError.forbidden(message ?? 'Only the group owner or an admin can do this');
  }
}

/** Some actions (transfer ownership, delete group) are owner-only. */
export function assertGroupOwner(member: ConversationMemberDocument, message?: string): void {
  if (member.role !== 'owner') {
    throw ApiError.forbidden(message ?? 'Only the group owner can do this');
  }
}
