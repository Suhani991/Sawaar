import { CLIENT_EVENTS, SERVER_EVENTS, type TypingBroadcast } from '@socket/events';
import { conversationRoom } from '@socket/socket-manager';
import { typingSchema } from '@socket/validation';
import type { AppSocket } from '@socket/auth';

/**
 * Typing indicators — pure ephemeral relay, never persisted. Only forwarded
 * when the socket has actually joined the conversation room (so a non-member
 * can't broadcast typing into a conversation), and only to the *other* members
 * in that room, never echoed back to the sender.
 */
export function registerTypingHandlers(socket: AppSocket): void {
  const userId = socket.data.userId;

  const relay = (isTyping: boolean) => (raw: unknown): void => {
    const parsed = typingSchema.safeParse(raw);
    if (!parsed.success) {
      return;
    }
    const room = conversationRoom(parsed.data.conversationId);
    if (!socket.rooms.has(room)) {
      return;
    }
    const payload: TypingBroadcast = {
      conversationId: parsed.data.conversationId,
      userId,
      isTyping,
    };
    socket.to(room).emit(SERVER_EVENTS.TYPING, payload);
  };

  socket.on(CLIENT_EVENTS.TYPING_START, relay(true));
  socket.on(CLIENT_EVENTS.TYPING_STOP, relay(false));
}
