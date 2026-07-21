import type { IMessageReadStatusRepository } from '@interfaces/message-read-status-repository.interface';
import type { IMessageRepository } from '@interfaces/message-repository.interface';
import type { IConversationMemberRepository } from '@interfaces/conversation-member-repository.interface';
import type { IRealtimeEmitter } from '@interfaces/realtime-emitter.interface';
import { messageReadStatusRepository } from '@repositories/message-read-status.repository';
import { messageRepository } from '@repositories/message.repository';
import { conversationMemberRepository } from '@repositories/conversation-member.repository';
import { socketEmitter } from '@socket/emitter';
import { requireActiveMembership } from '@services/messaging/permissions';
import { SERVER_EVENTS, type ReadReceiptBroadcast } from '@socket/events';
import { ApiError } from '@utils/ApiError';

/**
 * Advances the per-member read/delivery high-water marks (see
 * message-read-status.model.ts for why one mark beats a per-message table) and
 * broadcasts the receipt so senders' ✓/✓✓ update live. Marks only ever move
 * forward — a stale/older messageId is ignored rather than regressing the mark.
 */
export class ReadReceiptService {
  constructor(
    private readonly readStatusRepo: IMessageReadStatusRepository = messageReadStatusRepository,
    private readonly messageRepo: IMessageRepository = messageRepository,
    private readonly memberRepo: IConversationMemberRepository = conversationMemberRepository,
    private readonly emitter: IRealtimeEmitter = socketEmitter,
  ) {}

  async markRead(userId: string, conversationId: string, messageId: string): Promise<void> {
    const message = await this.requireMessageInConversation(userId, conversationId, messageId);

    const current = await this.readStatusRepo.findByConversationAndUser(conversationId, userId);
    if (current?.lastReadAt && current.lastReadAt >= message.createdAt) {
      return; // high-water mark only advances
    }

    const updated = await this.readStatusRepo.markRead(
      conversationId,
      userId,
      message._id,
      message.createdAt,
    );

    const broadcast: ReadReceiptBroadcast = {
      conversationId,
      userId,
      lastReadMessageId: messageId,
      lastReadAt: (updated.lastReadAt ?? message.createdAt).toISOString(),
    };
    this.emitter.emitToConversation(conversationId, SERVER_EVENTS.READ_RECEIPT, broadcast);
  }

  async markDelivered(userId: string, conversationId: string, messageId: string): Promise<void> {
    const message = await this.requireMessageInConversation(userId, conversationId, messageId);

    const current = await this.readStatusRepo.findByConversationAndUser(conversationId, userId);
    if (current?.lastDeliveredAt && current.lastDeliveredAt >= message.createdAt) {
      return;
    }

    await this.readStatusRepo.markDelivered(conversationId, userId, message._id, message.createdAt);

    this.emitter.emitToConversation(conversationId, SERVER_EVENTS.DELIVERED_RECEIPT, {
      conversationId,
      userId,
      lastDeliveredMessageId: messageId,
      lastDeliveredAt: message.createdAt.toISOString(),
    });
  }

  private async requireMessageInConversation(userId: string, conversationId: string, messageId: string) {
    await requireActiveMembership(this.memberRepo, conversationId, userId);
    const message = await this.messageRepo.findById(messageId);
    if (!message || message.conversationId.toString() !== conversationId) {
      throw ApiError.notFound('Message not found');
    }
    return message;
  }
}

export const readReceiptService = new ReadReceiptService();
