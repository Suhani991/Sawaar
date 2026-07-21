import {
  ConversationMemberModel,
  type ConversationMemberDocument,
  type ConversationMemberRole,
} from '@models/conversation-member.model';
import type {
  CreateConversationMemberInput,
  IConversationMemberRepository,
  ListMyMembershipsFilter,
  UpdateMemberFlagsInput,
} from '@interfaces/conversation-member-repository.interface';

const MAX_MEMBERS_PER_CONVERSATION = 500;
const MAX_CONVERSATIONS_PER_USER = 500;

export class ConversationMemberRepository implements IConversationMemberRepository {
  async create(input: CreateConversationMemberInput): Promise<ConversationMemberDocument> {
    return ConversationMemberModel.create(input);
  }

  async createMany(inputs: CreateConversationMemberInput[]): Promise<ConversationMemberDocument[]> {
    if (inputs.length === 0) {
      return [];
    }
    return ConversationMemberModel.insertMany(inputs);
  }

  async findById(id: string): Promise<ConversationMemberDocument | null> {
    return ConversationMemberModel.findById(id);
  }

  async findByConversationAndUser(
    conversationId: string,
    userId: string,
  ): Promise<ConversationMemberDocument | null> {
    return ConversationMemberModel.findOne({ conversationId, userId });
  }

  async listByConversation(conversationId: string): Promise<ConversationMemberDocument[]> {
    return ConversationMemberModel.find({ conversationId, leftAt: null })
      .sort({ createdAt: 1 })
      .limit(MAX_MEMBERS_PER_CONVERSATION);
  }

  async listByConversationIds(conversationIds: string[]): Promise<ConversationMemberDocument[]> {
    if (conversationIds.length === 0) {
      return [];
    }
    return ConversationMemberModel.find({
      conversationId: { $in: conversationIds },
      leftAt: null,
    }).limit(MAX_MEMBERS_PER_CONVERSATION * 10);
  }

  async listDistinctCoMemberIds(userId: string): Promise<string[]> {
    const myConversations = await ConversationMemberModel.find({ userId, leftAt: null })
      .select('conversationId')
      .limit(MAX_CONVERSATIONS_PER_USER)
      .lean();
    const conversationIds = myConversations.map((row) => row.conversationId);
    if (conversationIds.length === 0) {
      return [];
    }
    const coMembers = await ConversationMemberModel.find({
      conversationId: { $in: conversationIds },
      userId: { $ne: userId },
      leftAt: null,
    })
      .select('userId')
      .limit(MAX_MEMBERS_PER_CONVERSATION * 10)
      .lean();
    return Array.from(new Set(coMembers.map((row) => row.userId.toString())));
  }

  async listByUser(
    userId: string,
    filter: ListMyMembershipsFilter,
  ): Promise<ConversationMemberDocument[]> {
    const query: Record<string, unknown> = { userId, leftAt: null };
    if (!filter.includeArchived) {
      query.isArchived = false;
    }
    return ConversationMemberModel.find(query).limit(MAX_CONVERSATIONS_PER_USER);
  }

  async updateFlags(
    id: string,
    flags: UpdateMemberFlagsInput,
  ): Promise<ConversationMemberDocument | null> {
    return ConversationMemberModel.findByIdAndUpdate(id, { $set: flags }, { new: true });
  }

  async updateRole(
    id: string,
    role: ConversationMemberRole,
  ): Promise<ConversationMemberDocument | null> {
    return ConversationMemberModel.findByIdAndUpdate(id, { $set: { role } }, { new: true });
  }

  async setLeft(id: string): Promise<void> {
    await ConversationMemberModel.updateOne({ _id: id }, { $set: { leftAt: new Date() } });
  }

  async countActiveByConversation(conversationId: string): Promise<number> {
    return ConversationMemberModel.countDocuments({ conversationId, leftAt: null });
  }

  async deleteByConversation(conversationId: string): Promise<void> {
    await ConversationMemberModel.deleteMany({ conversationId });
  }
}

export const conversationMemberRepository = new ConversationMemberRepository();
