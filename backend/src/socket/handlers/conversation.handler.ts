import { conversationMemberRepository } from '@repositories/conversation-member.repository';
import { requireActiveMembership } from '@services/messaging/permissions';
import { CLIENT_EVENTS } from '@socket/events';
import { conversationRoom } from '@socket/socket-manager';
import { joinConversationSchema } from '@socket/validation';
import { ackOk, ackError, errorMessage, type Ack } from '@socket/handlers/ack';
import type { AppSocket } from '@socket/auth';

/**
 * Room membership events. Joining a conversation room is gated on an active
 * membership check — a socket can only receive a conversation's live messages
 * and typing after proving it belongs there.
 */
export function registerConversationHandlers(socket: AppSocket): void {
  const userId = socket.data.userId;

  socket.on(CLIENT_EVENTS.JOIN_CONVERSATION, async (raw: unknown, ack: Ack) => {
    const parsed = joinConversationSchema.safeParse(raw);
    if (!parsed.success) {
      ackError(ack, 'Invalid payload');
      return;
    }
    try {
      await requireActiveMembership(conversationMemberRepository, parsed.data.conversationId, userId);
      await socket.join(conversationRoom(parsed.data.conversationId));
      ackOk(ack);
    } catch (err) {
      ackError(ack, errorMessage(err));
    }
  });

  socket.on(CLIENT_EVENTS.LEAVE_CONVERSATION, async (raw: unknown, ack: Ack) => {
    const parsed = joinConversationSchema.safeParse(raw);
    if (!parsed.success) {
      ackError(ack, 'Invalid payload');
      return;
    }
    await socket.leave(conversationRoom(parsed.data.conversationId));
    ackOk(ack);
  });
}
