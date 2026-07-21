import type { Types } from 'mongoose';
import type { MessageReactionDocument } from '@models/message-reaction.model';

export interface CreateMessageReactionInput {
  messageId: Types.ObjectId;
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  emoji: string;
}

export interface IMessageReactionRepository {
  create(input: CreateMessageReactionInput): Promise<MessageReactionDocument>;
  findByMessageUserEmoji(
    messageId: string,
    userId: string,
    emoji: string,
  ): Promise<MessageReactionDocument | null>;
  deleteById(id: string): Promise<void>;
  /** Batch load reactions for a page of messages. */
  listByMessageIds(messageIds: string[]): Promise<MessageReactionDocument[]>;
  deleteByMessage(messageId: string): Promise<void>;
  deleteByConversation(conversationId: string): Promise<void>;
}
