import type { Types } from 'mongoose';
import type { MessageReadStatusDocument } from '@models/message-read-status.model';

export interface IMessageReadStatusRepository {
  findByConversationAndUser(
    conversationId: string,
    userId: string,
  ): Promise<MessageReadStatusDocument | null>;
  /** All members' read state for a conversation — powers "seen by". */
  listByConversation(conversationId: string): Promise<MessageReadStatusDocument[]>;
  /** The requester's read state across many conversations — batch-loads unread counts for the list. */
  listByUserAndConversations(
    userId: string,
    conversationIds: string[],
  ): Promise<MessageReadStatusDocument[]>;
  /** Advance the read high-water mark (upsert). */
  markRead(
    conversationId: string,
    userId: string,
    messageId: Types.ObjectId,
    at: Date,
  ): Promise<MessageReadStatusDocument>;
  /** Advance the delivered high-water mark (upsert). */
  markDelivered(
    conversationId: string,
    userId: string,
    messageId: Types.ObjectId,
    at: Date,
  ): Promise<MessageReadStatusDocument>;
  deleteByConversation(conversationId: string): Promise<void>;
}
