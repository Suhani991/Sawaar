import { MessageModel, type MessageDocument } from '@models/message.model';
import type {
  CreateMessageInput,
  IMessageRepository,
  MessageCountField,
} from '@interfaces/message-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

export class MessageRepository implements IMessageRepository {
  async create(input: CreateMessageInput): Promise<MessageDocument> {
    return MessageModel.create(input);
  }

  async findById(id: string): Promise<MessageDocument | null> {
    return MessageModel.findById(id);
  }

  async findByIds(ids: string[]): Promise<MessageDocument[]> {
    if (ids.length === 0) {
      return [];
    }
    return MessageModel.find({ _id: { $in: ids } });
  }

  async listByConversation(
    conversationId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<MessageDocument[]> {
    const query = {
      conversationId,
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return MessageModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async search(
    conversationIds: string[],
    query: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<MessageDocument[]> {
    if (conversationIds.length === 0) {
      return [];
    }
    const filter = {
      conversationId: { $in: conversationIds },
      isDeleted: false,
      $text: { $search: query },
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return MessageModel.find(filter).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async editText(id: string, text: string): Promise<MessageDocument | null> {
    return MessageModel.findByIdAndUpdate(
      id,
      { $set: { text, isEdited: true, editedAt: new Date() } },
      { new: true },
    );
  }

  async softDelete(id: string): Promise<MessageDocument | null> {
    return MessageModel.findByIdAndUpdate(
      id,
      { $set: { isDeleted: true, deletedAt: new Date(), text: null, sharePreview: null } },
      { new: true },
    );
  }

  async incrementCount(id: string, field: MessageCountField, delta: number): Promise<void> {
    await MessageModel.updateOne({ _id: id }, { $inc: { [field]: delta } });
  }

  async countSince(
    conversationId: string,
    since: Date | null,
    excludeSenderId: string,
  ): Promise<number> {
    const query: Record<string, unknown> = {
      conversationId,
      senderId: { $ne: excludeSenderId },
      isDeleted: false,
    };
    if (since) {
      query.createdAt = { $gt: since };
    }
    return MessageModel.countDocuments(query);
  }

  async deleteByConversation(conversationId: string): Promise<void> {
    await MessageModel.deleteMany({ conversationId });
  }

  async countAll(): Promise<number> {
    return MessageModel.countDocuments({});
  }
}

export const messageRepository = new MessageRepository();
