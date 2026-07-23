import type { Types } from 'mongoose';
import type { ISharePreview, MessageDocument, MessageType } from '@models/message.model';

export interface CreateMessageInput {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: MessageType;
  text?: string | null;
  sharePreview?: ISharePreview | null;
  replyToId?: Types.ObjectId | null;
  forwardedFromId?: Types.ObjectId | null;
}

export type MessageCountField = 'reactionsCount' | 'attachmentsCount';

export interface IMessageRepository {
  create(input: CreateMessageInput): Promise<MessageDocument>;
  findById(id: string): Promise<MessageDocument | null>;
  /** Batch load (e.g. reply-preview hydration for a page of messages). */
  findByIds(ids: string[]): Promise<MessageDocument[]>;
  /** Descending history within a conversation, cursor-paginated on (createdAt, _id). */
  listByConversation(
    conversationId: string,
    cursor: { sortValue: number; id: string } | null,
    fetchLimit: number,
  ): Promise<MessageDocument[]>;
  /** Full-text search scoped to the conversations the requester belongs to. */
  search(
    conversationIds: string[],
    query: string,
    cursor: { sortValue: number; id: string } | null,
    fetchLimit: number,
  ): Promise<MessageDocument[]>;
  editText(id: string, text: string): Promise<MessageDocument | null>;
  softDelete(id: string): Promise<MessageDocument | null>;
  incrementCount(id: string, field: MessageCountField, delta: number): Promise<void>;
  /** Unread = messages after `since`, excluding the requester's own. */
  countSince(conversationId: string, since: Date | null, excludeSenderId: string): Promise<number>;
  deleteByConversation(conversationId: string): Promise<void>;
  /** Sprint 16 (Admin Panel) — dashboard KPI: total messages sent platform-wide. */
  countAll(): Promise<number>;
}
