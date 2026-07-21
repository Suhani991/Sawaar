import type { Types } from 'mongoose';
import {
  MessageReadStatusModel,
  type MessageReadStatusDocument,
} from '@models/message-read-status.model';
import type { IMessageReadStatusRepository } from '@interfaces/message-read-status-repository.interface';

export class MessageReadStatusRepository implements IMessageReadStatusRepository {
  async findByConversationAndUser(
    conversationId: string,
    userId: string,
  ): Promise<MessageReadStatusDocument | null> {
    return MessageReadStatusModel.findOne({ conversationId, userId });
  }

  async listByConversation(conversationId: string): Promise<MessageReadStatusDocument[]> {
    return MessageReadStatusModel.find({ conversationId });
  }

  async listByUserAndConversations(
    userId: string,
    conversationIds: string[],
  ): Promise<MessageReadStatusDocument[]> {
    if (conversationIds.length === 0) {
      return [];
    }
    return MessageReadStatusModel.find({ userId, conversationId: { $in: conversationIds } });
  }

  async markRead(
    conversationId: string,
    userId: string,
    messageId: Types.ObjectId,
    at: Date,
  ): Promise<MessageReadStatusDocument> {
    return MessageReadStatusModel.findOneAndUpdate(
      { conversationId, userId },
      { $set: { lastReadMessageId: messageId, lastReadAt: at } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async markDelivered(
    conversationId: string,
    userId: string,
    messageId: Types.ObjectId,
    at: Date,
  ): Promise<MessageReadStatusDocument> {
    return MessageReadStatusModel.findOneAndUpdate(
      { conversationId, userId },
      { $set: { lastDeliveredMessageId: messageId, lastDeliveredAt: at } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async deleteByConversation(conversationId: string): Promise<void> {
    await MessageReadStatusModel.deleteMany({ conversationId });
  }
}

export const messageReadStatusRepository = new MessageReadStatusRepository();
