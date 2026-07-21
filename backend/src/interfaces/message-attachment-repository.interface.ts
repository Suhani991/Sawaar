import type { Types } from 'mongoose';
import type {
  MessageAttachmentDocument,
  MessageAttachmentType,
} from '@models/message-attachment.model';

export interface CreateMessageAttachmentInput {
  messageId: Types.ObjectId;
  conversationId: Types.ObjectId;
  uploaderId: Types.ObjectId;
  type: MessageAttachmentType;
  url: string;
  publicId: string;
  filename: string;
  bytes?: number | null;
  width?: number | null;
  height?: number | null;
}

export interface IMessageAttachmentRepository {
  createMany(inputs: CreateMessageAttachmentInput[]): Promise<MessageAttachmentDocument[]>;
  /** Batch load attachments for a page of messages. */
  listByMessageIds(messageIds: string[]): Promise<MessageAttachmentDocument[]>;
  /** "Search shared files" within a conversation, newest first, optional type filter. */
  listByConversation(
    conversationId: string,
    type: MessageAttachmentType | undefined,
    limit: number,
  ): Promise<MessageAttachmentDocument[]>;
  /** All attachments of a conversation — for Cloudinary cleanup on delete. */
  listAllByConversation(conversationId: string): Promise<MessageAttachmentDocument[]>;
  deleteByMessage(messageId: string): Promise<void>;
  deleteByConversation(conversationId: string): Promise<void>;
}
