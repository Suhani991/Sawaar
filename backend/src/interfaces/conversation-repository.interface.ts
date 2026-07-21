import type { Types } from 'mongoose';
import type { ConversationDocument, ConversationType } from '@models/conversation.model';

export interface CreateConversationInput {
  type: ConversationType;
  createdBy: Types.ObjectId;
  title?: string | null;
  ownerId?: Types.ObjectId | null;
  collaborationId?: Types.ObjectId | null;
  directKey?: string | null;
  avatarUrl?: string | null;
  avatarPublicId?: string | null;
}

export interface UpdateConversationInput {
  title?: string | null;
  ownerId?: Types.ObjectId;
  avatarUrl?: string | null;
  avatarPublicId?: string | null;
}

export interface LastMessageSnapshot {
  messageId: Types.ObjectId;
  preview: string;
  senderId: Types.ObjectId;
  at: Date;
}

export interface IConversationRepository {
  create(input: CreateConversationInput): Promise<ConversationDocument>;
  findById(id: string): Promise<ConversationDocument | null>;
  findByDirectKey(directKey: string): Promise<ConversationDocument | null>;
  /** Batch load for the "my conversations" list — one query for a page of memberships. */
  listByIds(ids: string[]): Promise<ConversationDocument[]>;
  updateById(id: string, input: UpdateConversationInput): Promise<ConversationDocument | null>;
  setLastMessage(id: string, snapshot: LastMessageSnapshot): Promise<void>;
  incrementMembersCount(id: string, delta: number): Promise<void>;
  deleteById(id: string): Promise<void>;
}
