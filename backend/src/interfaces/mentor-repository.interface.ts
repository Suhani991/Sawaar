import type { Types } from 'mongoose';
import type {
  MentorRecommendationDocument,
  MentorTask,
} from '@models/mentor-recommendation.model';
import type { MentorConversationDocument } from '@models/mentor-conversation.model';
import type { MentorHistoryDocument } from '@models/mentor-history.model';
import type { NormalizedPagination } from '@utils/pagination';

export interface UpsertRecommendationInput {
  ownerId: Types.ObjectId;
  task: MentorTask;
  contextHash: string;
  projectId: Types.ObjectId | null;
  payload: Record<string, unknown>;
  provider: string;
}

export interface RecommendationCacheKey {
  ownerId: string;
  task: MentorTask;
  projectId: string | null;
  contextHash: string;
}

export interface IMentorRecommendationRepository {
  /** The cache lookup — a hit means the same advice from the same context already exists. */
  findCached(key: RecommendationCacheKey): Promise<MentorRecommendationDocument | null>;
  upsert(input: UpsertRecommendationInput): Promise<MentorRecommendationDocument>;
  listByOwner(ownerId: string, limit: number): Promise<MentorRecommendationDocument[]>;
}

export interface CreateConversationInput {
  ownerId: Types.ObjectId;
  title: string;
}

export interface IMentorConversationRepository {
  create(input: CreateConversationInput): Promise<MentorConversationDocument>;
  findById(id: string): Promise<MentorConversationDocument | null>;
  listByOwner(
    ownerId: string,
    pagination: NormalizedPagination,
  ): Promise<{ items: MentorConversationDocument[]; totalItems: number }>;
  recordTurn(id: string, at: Date): Promise<void>;
  deleteById(id: string): Promise<void>;
}

export interface AppendHistoryInput {
  conversationId: Types.ObjectId;
  ownerId: Types.ObjectId;
  prompt: string;
  response: string;
  provider: string;
}

export interface IMentorHistoryRepository {
  append(input: AppendHistoryInput): Promise<MentorHistoryDocument>;
  /** Oldest-first turns for a thread — the chat transcript. */
  listByConversation(conversationId: string, limit: number): Promise<MentorHistoryDocument[]>;
  /** Most recent turns, used to build the bounded prompt window (never the whole thread). */
  listRecentByConversation(
    conversationId: string,
    limit: number,
  ): Promise<MentorHistoryDocument[]>;
  deleteByConversation(conversationId: string): Promise<void>;
  /** Sprint 16 (Admin Panel/AI Monitoring) — Style Mentor volume: total prompt/response turns. */
  countAll(): Promise<number>;
}
