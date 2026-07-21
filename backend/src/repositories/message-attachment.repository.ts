import {
  MessageAttachmentModel,
  type MessageAttachmentDocument,
  type MessageAttachmentType,
} from '@models/message-attachment.model';
import type {
  CreateMessageAttachmentInput,
  IMessageAttachmentRepository,
} from '@interfaces/message-attachment-repository.interface';

const MAX_ATTACHMENTS_PER_PAGE = 200;
const MAX_ATTACHMENTS_FOR_CLEANUP = 5000;

export class MessageAttachmentRepository implements IMessageAttachmentRepository {
  async createMany(inputs: CreateMessageAttachmentInput[]): Promise<MessageAttachmentDocument[]> {
    if (inputs.length === 0) {
      return [];
    }
    // Normalize optional fields to null so the insertMany input shape matches
    // IMessageAttachment exactly (no `undefined`, which its return type rejects).
    const docs = inputs.map((input) => ({
      ...input,
      bytes: input.bytes ?? null,
      width: input.width ?? null,
      height: input.height ?? null,
    }));
    return MessageAttachmentModel.insertMany(docs);
  }

  async listByMessageIds(messageIds: string[]): Promise<MessageAttachmentDocument[]> {
    if (messageIds.length === 0) {
      return [];
    }
    return MessageAttachmentModel.find({ messageId: { $in: messageIds } });
  }

  async listByConversation(
    conversationId: string,
    type: MessageAttachmentType | undefined,
    limit: number,
  ): Promise<MessageAttachmentDocument[]> {
    const query: Record<string, unknown> = { conversationId };
    if (type) {
      query.type = type;
    }
    return MessageAttachmentModel.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, MAX_ATTACHMENTS_PER_PAGE));
  }

  async listAllByConversation(conversationId: string): Promise<MessageAttachmentDocument[]> {
    return MessageAttachmentModel.find({ conversationId }).limit(MAX_ATTACHMENTS_FOR_CLEANUP);
  }

  async deleteByMessage(messageId: string): Promise<void> {
    await MessageAttachmentModel.deleteMany({ messageId });
  }

  async deleteByConversation(conversationId: string): Promise<void> {
    await MessageAttachmentModel.deleteMany({ conversationId });
  }
}

export const messageAttachmentRepository = new MessageAttachmentRepository();
