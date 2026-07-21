import { ConversationModel, type ConversationDocument } from '@models/conversation.model';
import type {
  CreateConversationInput,
  IConversationRepository,
  LastMessageSnapshot,
  UpdateConversationInput,
} from '@interfaces/conversation-repository.interface';

export class ConversationRepository implements IConversationRepository {
  async create(input: CreateConversationInput): Promise<ConversationDocument> {
    return ConversationModel.create(input);
  }

  async findById(id: string): Promise<ConversationDocument | null> {
    return ConversationModel.findById(id);
  }

  async findByDirectKey(directKey: string): Promise<ConversationDocument | null> {
    return ConversationModel.findOne({ directKey });
  }

  async listByIds(ids: string[]): Promise<ConversationDocument[]> {
    if (ids.length === 0) {
      return [];
    }
    return ConversationModel.find({ _id: { $in: ids } });
  }

  async updateById(id: string, input: UpdateConversationInput): Promise<ConversationDocument | null> {
    return ConversationModel.findByIdAndUpdate(id, { $set: input }, { new: true });
  }

  async setLastMessage(id: string, snapshot: LastMessageSnapshot): Promise<void> {
    await ConversationModel.updateOne(
      { _id: id },
      {
        $set: {
          lastMessageId: snapshot.messageId,
          lastMessagePreview: snapshot.preview,
          lastMessageSenderId: snapshot.senderId,
          lastMessageAt: snapshot.at,
        },
      },
    );
  }

  async incrementMembersCount(id: string, delta: number): Promise<void> {
    await ConversationModel.updateOne({ _id: id }, { $inc: { membersCount: delta } });
  }

  async deleteById(id: string): Promise<void> {
    await ConversationModel.deleteOne({ _id: id });
  }
}

export const conversationRepository = new ConversationRepository();
