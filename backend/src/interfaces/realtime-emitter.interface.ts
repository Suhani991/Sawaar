/**
 * The seam between services and the socket transport. Services depend on this
 * interface (constructor-injected, defaulting to the real socket emitter) and
 * never import socket.io — so every service stays unit-testable with a no-op
 * mock, and a future Redis-backed cross-node emitter drops in here with zero
 * service changes.
 */
export interface IRealtimeEmitter {
  /** Emit to every socket in a user's personal room (`user:{id}`) — all their tabs/devices. */
  emitToUser(userId: string, event: string, payload: unknown): void;
  /** Convenience fan-out — emit the same event to each user's personal room. */
  emitToUsers(userIds: string[], event: string, payload: unknown): void;
  /** Emit to everyone currently in a conversation room (`conversation:{id}`). */
  emitToConversation(conversationId: string, event: string, payload: unknown): void;
}
