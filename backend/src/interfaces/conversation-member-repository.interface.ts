import type { Types } from 'mongoose';
import type {
  ConversationMemberDocument,
  ConversationMemberRole,
} from '@models/conversation-member.model';

export interface CreateConversationMemberInput {
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: ConversationMemberRole;
}

export interface UpdateMemberFlagsInput {
  isPinned?: boolean;
  isArchived?: boolean;
  isMuted?: boolean;
}

export interface ListMyMembershipsFilter {
  /** When false/undefined, archived conversations are excluded from the main list. */
  includeArchived?: boolean;
}

export interface IConversationMemberRepository {
  create(input: CreateConversationMemberInput): Promise<ConversationMemberDocument>;
  createMany(inputs: CreateConversationMemberInput[]): Promise<ConversationMemberDocument[]>;
  findById(id: string): Promise<ConversationMemberDocument | null>;
  findByConversationAndUser(
    conversationId: string,
    userId: string,
  ): Promise<ConversationMemberDocument | null>;
  /** Active members (leftAt: null) of a conversation. */
  listByConversation(conversationId: string): Promise<ConversationMemberDocument[]>;
  /** Active members across many conversations in one query — batch-loads the list's participants. */
  listByConversationIds(conversationIds: string[]): Promise<ConversationMemberDocument[]>;
  /** The requesting user's active memberships — feeds the conversation list. */
  listByUser(userId: string, filter: ListMyMembershipsFilter): Promise<ConversationMemberDocument[]>;
  /** Distinct userIds that share at least one active conversation with `userId` — for presence fan-out. */
  listDistinctCoMemberIds(userId: string): Promise<string[]>;
  updateFlags(id: string, flags: UpdateMemberFlagsInput): Promise<ConversationMemberDocument | null>;
  updateRole(id: string, role: ConversationMemberRole): Promise<ConversationMemberDocument | null>;
  setLeft(id: string): Promise<void>;
  countActiveByConversation(conversationId: string): Promise<number>;
  deleteByConversation(conversationId: string): Promise<void>;
}
