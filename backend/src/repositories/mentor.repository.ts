import {
  MentorRecommendationModel,
  type MentorRecommendationDocument,
} from '@models/mentor-recommendation.model';
import {
  MentorConversationModel,
  type MentorConversationDocument,
} from '@models/mentor-conversation.model';
import { MentorHistoryModel, type MentorHistoryDocument } from '@models/mentor-history.model';
import type {
  AppendHistoryInput,
  CreateConversationInput,
  IMentorConversationRepository,
  IMentorHistoryRepository,
  IMentorRecommendationRepository,
  RecommendationCacheKey,
  UpsertRecommendationInput,
} from '@interfaces/mentor-repository.interface';
import type { NormalizedPagination } from '@utils/pagination';

export class MentorRecommendationRepository implements IMentorRecommendationRepository {
  async findCached(key: RecommendationCacheKey): Promise<MentorRecommendationDocument | null> {
    return MentorRecommendationModel.findOne({
      ownerId: key.ownerId,
      task: key.task,
      projectId: key.projectId,
      contextHash: key.contextHash,
    });
  }

  async upsert(input: UpsertRecommendationInput): Promise<MentorRecommendationDocument> {
    const updated = await MentorRecommendationModel.findOneAndUpdate(
      {
        ownerId: input.ownerId,
        task: input.task,
        projectId: input.projectId,
        contextHash: input.contextHash,
      },
      { $set: input },
      { new: true, upsert: true },
    );
    if (!updated) {
      throw new Error('Mentor recommendation upsert unexpectedly returned no document');
    }
    return updated;
  }

  async listByOwner(ownerId: string, limit: number): Promise<MentorRecommendationDocument[]> {
    return MentorRecommendationModel.find({ ownerId }).sort({ createdAt: -1 }).limit(limit);
  }
}

export class MentorConversationRepository implements IMentorConversationRepository {
  async create(input: CreateConversationInput): Promise<MentorConversationDocument> {
    return MentorConversationModel.create({ ...input, lastMessageAt: new Date() });
  }

  async findById(id: string): Promise<MentorConversationDocument | null> {
    return MentorConversationModel.findById(id);
  }

  async listByOwner(
    ownerId: string,
    pagination: NormalizedPagination,
  ): Promise<{ items: MentorConversationDocument[]; totalItems: number }> {
    const query = { ownerId };
    const [items, totalItems] = await Promise.all([
      MentorConversationModel.find(query)
        .sort({ lastMessageAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      MentorConversationModel.countDocuments(query),
    ]);
    return { items, totalItems };
  }

  async recordTurn(id: string, at: Date): Promise<void> {
    await MentorConversationModel.updateOne(
      { _id: id },
      { $inc: { messageCount: 1 }, $set: { lastMessageAt: at } },
    );
  }

  async deleteById(id: string): Promise<void> {
    await MentorConversationModel.deleteOne({ _id: id });
  }
}

export class MentorHistoryRepository implements IMentorHistoryRepository {
  async append(input: AppendHistoryInput): Promise<MentorHistoryDocument> {
    return MentorHistoryModel.create(input);
  }

  async listByConversation(
    conversationId: string,
    limit: number,
  ): Promise<MentorHistoryDocument[]> {
    return MentorHistoryModel.find({ conversationId }).sort({ createdAt: 1 }).limit(limit);
  }

  async listRecentByConversation(
    conversationId: string,
    limit: number,
  ): Promise<MentorHistoryDocument[]> {
    // Newest-first for the index, reversed by the caller into chronological order.
    return MentorHistoryModel.find({ conversationId }).sort({ createdAt: -1 }).limit(limit);
  }

  async deleteByConversation(conversationId: string): Promise<void> {
    await MentorHistoryModel.deleteMany({ conversationId });
  }

  async countAll(): Promise<number> {
    return MentorHistoryModel.countDocuments({});
  }
}

export const mentorRecommendationRepository = new MentorRecommendationRepository();
export const mentorConversationRepository = new MentorConversationRepository();
export const mentorHistoryRepository = new MentorHistoryRepository();
