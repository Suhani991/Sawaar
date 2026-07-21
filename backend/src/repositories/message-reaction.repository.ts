import {
  MessageReactionModel,
  type MessageReactionDocument,
} from '@models/message-reaction.model';
import type {
  CreateMessageReactionInput,
  IMessageReactionRepository,
} from '@interfaces/message-reaction-repository.interface';

const MAX_REACTIONS_PER_PAGE = 500;

export class MessageReactionRepository implements IMessageReactionRepository {
  async create(input: CreateMessageReactionInput): Promise<MessageReactionDocument> {
    return MessageReactionModel.create(input);
  }

  async findByMessageUserEmoji(
    messageId: string,
    userId: string,
    emoji: string,
  ): Promise<MessageReactionDocument | null> {
    return MessageReactionModel.findOne({ messageId, userId, emoji });
  }

  async deleteById(id: string): Promise<void> {
    await MessageReactionModel.deleteOne({ _id: id });
  }

  async listByMessageIds(messageIds: string[]): Promise<MessageReactionDocument[]> {
    if (messageIds.length === 0) {
      return [];
    }
    return MessageReactionModel.find({ messageId: { $in: messageIds } }).limit(MAX_REACTIONS_PER_PAGE);
  }

  async deleteByMessage(messageId: string): Promise<void> {
    await MessageReactionModel.deleteMany({ messageId });
  }

  async deleteByConversation(conversationId: string): Promise<void> {
    await MessageReactionModel.deleteMany({ conversationId });
  }
}

export const messageReactionRepository = new MessageReactionRepository();
