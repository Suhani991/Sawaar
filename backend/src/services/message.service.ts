import { Types } from 'mongoose';
import type { MessageDocument, ISharePreview, MessageType, SharePreviewKind } from '@models/message.model';
import type { CreateMessageAttachmentInput } from '@interfaces/message-attachment-repository.interface';
import type { IMessageRepository } from '@interfaces/message-repository.interface';
import type { IMessageAttachmentRepository } from '@interfaces/message-attachment-repository.interface';
import type { IMessageReactionRepository } from '@interfaces/message-reaction-repository.interface';
import type { IConversationRepository } from '@interfaces/conversation-repository.interface';
import type { IConversationMemberRepository } from '@interfaces/conversation-member-repository.interface';
import type { IMessageReadStatusRepository } from '@interfaces/message-read-status-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import type { IRealtimeEmitter } from '@interfaces/realtime-emitter.interface';
import { messageRepository } from '@repositories/message.repository';
import { messageAttachmentRepository } from '@repositories/message-attachment.repository';
import { messageReactionRepository } from '@repositories/message-reaction.repository';
import { conversationRepository } from '@repositories/conversation.repository';
import { conversationMemberRepository } from '@repositories/conversation-member.repository';
import { messageReadStatusRepository } from '@repositories/message-read-status.repository';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { cloudinaryService } from '@services/cloudinary.service';
import { socketEmitter } from '@socket/emitter';
import { enrichDesigners, UNKNOWN_DESIGNER } from '@services/designer-summary';
import { requireActiveMembership, assertGroupManager } from '@services/messaging/permissions';
import { notificationHooks } from '@services/notifications/notification-hooks';
import { resolveMentions } from '@utils/mentions';
import {
  toMessageDto,
  toAttachmentDto,
  toReplyPreviewDto,
  summarizeReactions,
  type MessageDto,
  type ReactionSummaryDto,
} from '@services/messaging/dto';
import { SERVER_EVENTS } from '@socket/events';
import { assertValidAttachmentFile } from '@utils/media-validation';
import { normalizeCursorPagination, buildCursorPage } from '@utils/cursor-pagination';
import { ApiError } from '@utils/ApiError';
import type { CursorPaginatedResult } from '@sawaar/shared';

const PREVIEW_MAX = 280;

export interface SharePreviewInput {
  kind: SharePreviewKind;
  refId: string;
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
}

export interface SendMessageInput {
  text?: string;
  replyToId?: string;
  sharePreview?: SharePreviewInput;
}

function normalizeSharePreview(input?: SharePreviewInput): ISharePreview | null {
  if (!input) {
    return null;
  }
  return {
    kind: input.kind,
    refId: input.refId,
    title: input.title,
    subtitle: input.subtitle ?? null,
    imageUrl: input.imageUrl ?? null,
  };
}

export interface MessageFeedQuery {
  cursor?: string;
  limit?: number;
}

function buildPreview(message: MessageDocument): string {
  if (message.type === 'share' && message.sharePreview) {
    return `Shared: ${message.sharePreview.title}`.slice(0, PREVIEW_MAX);
  }
  if (message.type === 'image') {
    return message.text || '📷 Photo';
  }
  if (message.type === 'video') {
    return message.text || '🎥 Video';
  }
  if (message.type === 'document') {
    return message.text || '📎 Document';
  }
  return (message.text ?? '').slice(0, PREVIEW_MAX);
}

/**
 * The messaging hub. Text/share messages arrive over the socket `sendMessage`
 * event; attachment messages arrive over REST multipart — both converge on the
 * same `finalizeAndBroadcast` path, so persistence, the denormalized
 * conversation preview, read-mark advancement, realtime fan-out and the
 * notification hooks all happen in exactly one place regardless of transport.
 */
export class MessageService {
  constructor(
    private readonly messageRepo: IMessageRepository = messageRepository,
    private readonly attachmentRepo: IMessageAttachmentRepository = messageAttachmentRepository,
    private readonly reactionRepo: IMessageReactionRepository = messageReactionRepository,
    private readonly conversationRepo: IConversationRepository = conversationRepository,
    private readonly memberRepo: IConversationMemberRepository = conversationMemberRepository,
    private readonly readStatusRepo: IMessageReadStatusRepository = messageReadStatusRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly cloudinary: ICloudinaryService = cloudinaryService,
    private readonly emitter: IRealtimeEmitter = socketEmitter,
  ) {}

  // ------------------------------------------------------------ send (text/share)

  async sendMessage(senderId: string, conversationId: string, input: SendMessageInput): Promise<MessageDto> {
    await requireActiveMembership(this.memberRepo, conversationId, senderId);

    const text = input.text?.trim() || null;
    const sharePreview = normalizeSharePreview(input.sharePreview);
    if (!text && !sharePreview) {
      throw ApiError.badRequest('A message must have text or shared content');
    }

    const replyTo = await this.resolveReply(conversationId, input.replyToId);
    const type: MessageType = sharePreview ? 'share' : 'text';

    const created = await this.messageRepo.create({
      conversationId: new Types.ObjectId(conversationId),
      senderId: new Types.ObjectId(senderId),
      type,
      text,
      sharePreview,
      replyToId: replyTo ? replyTo._id : null,
    });

    return this.finalizeAndBroadcast(created, senderId, replyTo);
  }

  // ------------------------------------------------------------ send (attachments)

  async sendAttachmentMessage(
    senderId: string,
    conversationId: string,
    files: Express.Multer.File[],
    input: SendMessageInput,
  ): Promise<MessageDto> {
    await requireActiveMembership(this.memberRepo, conversationId, senderId);
    if (files.length === 0) {
      throw ApiError.badRequest('At least one file is required');
    }

    const replyTo = await this.resolveReply(conversationId, input.replyToId);
    const text = input.text?.trim() || null;

    // Validate every file up front, before spending any Cloudinary upload.
    const resourceTypes = files.map((file) => assertValidAttachmentFile(file));
    const firstType = resourceTypes[0];
    const messageType: MessageType =
      firstType === 'image' ? 'image' : firstType === 'video' ? 'video' : 'document';

    const created = await this.messageRepo.create({
      conversationId: new Types.ObjectId(conversationId),
      senderId: new Types.ObjectId(senderId),
      type: messageType,
      text,
      replyToId: replyTo ? replyTo._id : null,
    });

    const folder = `sawaar/messages/${conversationId}`;
    const attachmentInputs: CreateMessageAttachmentInput[] = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const resourceType = resourceTypes[i];
      const uploaded =
        resourceType === 'image'
          ? await this.cloudinary.uploadImage(file.buffer, folder)
          : resourceType === 'video'
            ? await this.cloudinary.uploadVideo(file.buffer, folder)
            : await this.cloudinary.uploadRaw(file.buffer, folder);
      attachmentInputs.push({
        messageId: created._id,
        conversationId: created.conversationId,
        uploaderId: created.senderId,
        type: resourceType,
        url: uploaded.url,
        publicId: uploaded.publicId,
        filename: file.originalname,
        bytes: uploaded.bytes ?? file.size,
        width: uploaded.width ?? null,
        height: uploaded.height ?? null,
      });
    }

    await this.attachmentRepo.createMany(attachmentInputs);
    await this.messageRepo.incrementCount(created.id as string, 'attachmentsCount', attachmentInputs.length);

    const members = await this.memberRepo.listByConversation(conversationId);
    notificationHooks.onSharedFile({
      conversationId,
      messageId: created.id as string,
      senderId,
      recipientIds: members.map((m) => m.userId.toString()).filter((id) => id !== senderId),
      attachmentCount: attachmentInputs.length,
    });

    return this.finalizeAndBroadcast(created, senderId, replyTo);
  }

  // ------------------------------------------------------------ read history

  async listMessages(
    userId: string,
    conversationId: string,
    query: MessageFeedQuery,
  ): Promise<CursorPaginatedResult<MessageDto>> {
    await requireActiveMembership(this.memberRepo, conversationId, userId);
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.messageRepo.listByConversation(conversationId, cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );
    const items = await this.assembleMessageDtos(page.items, userId);
    return { items, nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  // ------------------------------------------------------------ search

  /** Full-text search across every conversation the requester belongs to. */
  async searchMessages(
    userId: string,
    q: string,
    query: MessageFeedQuery,
  ): Promise<CursorPaginatedResult<MessageDto>> {
    const term = q.trim();
    if (!term) {
      return { items: [], nextCursor: null, hasMore: false };
    }
    const memberships = await this.memberRepo.listByUser(userId, { includeArchived: true });
    const conversationIds = memberships.map((m) => m.conversationId.toString());
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.messageRepo.search(conversationIds, term, cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );
    const items = await this.assembleMessageDtos(page.items, userId);
    return { items, nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  // ------------------------------------------------------------ edit / delete / forward

  async editMessage(userId: string, messageId: string, text: string): Promise<MessageDto> {
    const message = await this.requireMessage(messageId);
    if (message.senderId.toString() !== userId) {
      throw ApiError.forbidden('You can only edit your own messages');
    }
    if (message.isDeleted) {
      throw ApiError.badRequest('A deleted message cannot be edited');
    }
    await requireActiveMembership(this.memberRepo, message.conversationId.toString(), userId);

    const trimmed = text.trim();
    if (!trimmed) {
      throw ApiError.badRequest('Message text cannot be empty');
    }
    const updated = await this.messageRepo.editText(messageId, trimmed);
    const [dto] = await this.assembleMessageDtos([updated ?? message], userId);
    this.emitter.emitToConversation(message.conversationId.toString(), SERVER_EVENTS.MESSAGE_EDITED, dto);
    return dto;
  }

  async deleteMessage(userId: string, messageId: string): Promise<MessageDto> {
    const message = await this.requireMessage(messageId);
    const membership = await requireActiveMembership(
      this.memberRepo,
      message.conversationId.toString(),
      userId,
    );
    const isSender = message.senderId.toString() === userId;
    if (!isSender) {
      assertGroupManager(membership, 'You can only delete your own messages');
    }

    // Clean up Cloudinary assets, then drop attachment + reaction rows.
    const attachments = await this.attachmentRepo.listByMessageIds([messageId]);
    await Promise.all(
      attachments.map((attachment) => this.cloudinary.deleteAsset(attachment.publicId, attachment.type)),
    );
    await this.attachmentRepo.deleteByMessage(messageId);
    await this.reactionRepo.deleteByMessage(messageId);

    const deleted = await this.messageRepo.softDelete(messageId);
    const [dto] = await this.assembleMessageDtos([deleted ?? message], userId);
    this.emitter.emitToConversation(message.conversationId.toString(), SERVER_EVENTS.MESSAGE_DELETED, {
      conversationId: message.conversationId.toString(),
      messageId,
    });
    return dto;
  }

  async forwardMessage(userId: string, messageId: string, targetConversationId: string): Promise<MessageDto> {
    const source = await this.requireMessage(messageId);
    if (source.isDeleted) {
      throw ApiError.badRequest('A deleted message cannot be forwarded');
    }
    await requireActiveMembership(this.memberRepo, source.conversationId.toString(), userId);
    await requireActiveMembership(this.memberRepo, targetConversationId, userId);

    const created = await this.messageRepo.create({
      conversationId: new Types.ObjectId(targetConversationId),
      senderId: new Types.ObjectId(userId),
      type: source.type,
      text: source.text,
      sharePreview: source.sharePreview,
      forwardedFromId: source._id,
    });

    // Reference the same Cloudinary assets (no re-upload) under new attachment rows.
    const sourceAttachments = await this.attachmentRepo.listByMessageIds([messageId]);
    if (sourceAttachments.length > 0) {
      await this.attachmentRepo.createMany(
        sourceAttachments.map((attachment) => ({
          messageId: created._id,
          conversationId: created.conversationId,
          uploaderId: new Types.ObjectId(userId),
          type: attachment.type,
          url: attachment.url,
          publicId: attachment.publicId,
          filename: attachment.filename,
          bytes: attachment.bytes,
          width: attachment.width,
          height: attachment.height,
        })),
      );
      await this.messageRepo.incrementCount(created.id as string, 'attachmentsCount', sourceAttachments.length);
    }

    return this.finalizeAndBroadcast(created, userId, null);
  }

  // ------------------------------------------------------------ reactions

  async toggleReaction(userId: string, messageId: string, emoji: string): Promise<ReactionSummaryDto[]> {
    const message = await this.requireMessage(messageId);
    if (message.isDeleted) {
      throw ApiError.badRequest('You cannot react to a deleted message');
    }
    await requireActiveMembership(this.memberRepo, message.conversationId.toString(), userId);

    const existing = await this.reactionRepo.findByMessageUserEmoji(messageId, userId, emoji);
    if (existing) {
      await this.reactionRepo.deleteById(existing.id as string);
      await this.messageRepo.incrementCount(messageId, 'reactionsCount', -1);
    } else {
      await this.reactionRepo.create({
        messageId: message._id,
        conversationId: message.conversationId,
        userId: new Types.ObjectId(userId),
        emoji,
      });
      await this.messageRepo.incrementCount(messageId, 'reactionsCount', 1);
    }

    const reactions = await this.reactionRepo.listByMessageIds([messageId]);
    const summary = summarizeReactions(reactions, userId);
    this.emitter.emitToConversation(message.conversationId.toString(), SERVER_EVENTS.MESSAGE_REACTION, {
      conversationId: message.conversationId.toString(),
      messageId,
      reactions: summary,
    });
    return summary;
  }

  // ------------------------------------------------------------ helpers

  private async resolveReply(conversationId: string, replyToId?: string): Promise<MessageDocument | null> {
    if (!replyToId) {
      return null;
    }
    const reply = await this.messageRepo.findById(replyToId);
    if (!reply || reply.conversationId.toString() !== conversationId) {
      throw ApiError.badRequest('The message being replied to is not in this conversation');
    }
    return reply;
  }

  private async requireMessage(messageId: string): Promise<MessageDocument> {
    const message = await this.messageRepo.findById(messageId);
    if (!message) {
      throw ApiError.notFound('Message not found');
    }
    return message;
  }

  /**
   * The single tail every write path funnels through: denormalized preview,
   * sender read-mark, realtime fan-out (full message to the conversation room,
   * light preview to each member's personal room) and the new-message hook.
   */
  private async finalizeAndBroadcast(
    message: MessageDocument,
    senderId: string,
    replyTo: MessageDocument | null,
  ): Promise<MessageDto> {
    const conversationId = message.conversationId.toString();
    const preview = buildPreview(message);

    await this.conversationRepo.setLastMessage(conversationId, {
      messageId: message._id,
      preview,
      senderId: message.senderId,
      at: message.createdAt,
    });
    // Sender has implicitly read their own message.
    await this.readStatusRepo.markRead(conversationId, senderId, message._id, message.createdAt);

    const members = await this.memberRepo.listByConversation(conversationId);
    const recipientIds = members.map((m) => m.userId.toString()).filter((id) => id !== senderId);

    const [dto] = await this.assembleMessageDtos([message], senderId, replyTo ? [replyTo] : []);

    this.emitter.emitToConversation(conversationId, SERVER_EVENTS.RECEIVE_MESSAGE, dto);
    this.emitter.emitToUsers(members.map((m) => m.userId.toString()), SERVER_EVENTS.CONVERSATION_UPDATED, {
      conversationId,
      lastMessagePreview: preview,
      lastMessageSenderId: senderId,
      lastMessageAt: message.createdAt.toISOString(),
      messageId: message.id as string,
    });

    notificationHooks.onNewMessage({
      conversationId,
      messageId: message.id as string,
      senderId,
      recipientIds,
      preview,
      isGroup: members.length > 2,
    });
    if (replyTo && replyTo.senderId.toString() !== senderId) {
      notificationHooks.onReply({
        conversationId,
        messageId: message.id as string,
        senderId,
        replyToSenderId: replyTo.senderId.toString(),
      });
    }
    if (message.text) {
      const mentionedUserIds = (await resolveMentions(message.text, this.userRepo)).filter(
        (id) => id !== senderId && recipientIds.includes(id),
      );
      if (mentionedUserIds.length > 0) {
        notificationHooks.onMention({ conversationId, messageId: message.id as string, senderId, mentionedUserIds });
      }
    }

    return dto;
  }

  /** Batch-hydrates a page of messages into DTOs — one query per related collection, no N+1. */
  private async assembleMessageDtos(
    messages: MessageDocument[],
    currentUserId: string,
    preloadedReplies: MessageDocument[] = [],
  ): Promise<MessageDto[]> {
    if (messages.length === 0) {
      return [];
    }
    const messageIds = messages.map((m) => m.id as string);
    const senderIds = messages.map((m) => m.senderId.toString());
    const replyIds = messages
      .map((m) => (m.replyToId ? m.replyToId.toString() : null))
      .filter((id): id is string => id !== null);

    const preloadedReplyIds = new Set(preloadedReplies.map((r) => r.id as string));
    const missingReplyIds = replyIds.filter((id) => !preloadedReplyIds.has(id));

    const [senders, attachments, reactions, fetchedReplies] = await Promise.all([
      enrichDesigners(senderIds, this.profileRepo, this.userRepo),
      this.attachmentRepo.listByMessageIds(messageIds),
      this.reactionRepo.listByMessageIds(messageIds),
      this.messageRepo.findByIds(missingReplyIds),
    ]);

    const attachmentsByMessage = new Map<string, typeof attachments>();
    for (const attachment of attachments) {
      const key = attachment.messageId.toString();
      attachmentsByMessage.set(key, [...(attachmentsByMessage.get(key) ?? []), attachment]);
    }
    const reactionsByMessage = new Map<string, typeof reactions>();
    for (const reaction of reactions) {
      const key = reaction.messageId.toString();
      reactionsByMessage.set(key, [...(reactionsByMessage.get(key) ?? []), reaction]);
    }
    const replyById = new Map<string, MessageDocument>();
    for (const reply of [...preloadedReplies, ...fetchedReplies]) {
      replyById.set(reply.id as string, reply);
    }

    return messages.map((message) => {
      const messageId = message.id as string;
      const reply = message.replyToId ? replyById.get(message.replyToId.toString()) : undefined;
      return toMessageDto(message, {
        sender: senders.get(message.senderId.toString()) ?? UNKNOWN_DESIGNER,
        attachments: (attachmentsByMessage.get(messageId) ?? []).map(toAttachmentDto),
        reactions: summarizeReactions(reactionsByMessage.get(messageId) ?? [], currentUserId),
        replyTo: reply ? toReplyPreviewDto(reply) : null,
      });
    });
  }
}

export const messageService = new MessageService();
