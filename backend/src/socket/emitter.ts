import type { IRealtimeEmitter } from '@interfaces/realtime-emitter.interface';
import { socketManager } from '@socket/socket-manager';

/**
 * The production `IRealtimeEmitter` — a thin adapter over SocketManager's room
 * fan-out. This is the default injected into every messaging service; unit
 * tests pass a no-op/mock instead. Swapping this for a Redis-adapter-backed
 * emitter (cross-node broadcast) is the only change needed to scale out.
 */
export class SocketEmitter implements IRealtimeEmitter {
  emitToUser(userId: string, event: string, payload: unknown): void {
    socketManager.emitToUser(userId, event, payload);
  }

  emitToUsers(userIds: string[], event: string, payload: unknown): void {
    socketManager.emitToUsers(userIds, event, payload);
  }

  emitToConversation(conversationId: string, event: string, payload: unknown): void {
    socketManager.emitToConversation(conversationId, event, payload);
  }
}

export const socketEmitter = new SocketEmitter();
