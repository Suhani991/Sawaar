import type { Server as SocketIOServer } from 'socket.io';

export function userRoom(userId: string): string {
  return `user:${userId}`;
}

export function conversationRoom(conversationId: string): string {
  return `conversation:${conversationId}`;
}

/**
 * The single-node presence registry + room fan-out. Tracks `userId → set of
 * socketIds` (multi-tab/device aware) so presence flips online on the first
 * socket and offline on the last. Emits are guarded on `io` being attached, so
 * a service can call the emitter in a test or pre-boot context and it simply
 * no-ops instead of throwing.
 *
 * The in-memory maps are exactly the pieces a future Redis presence store +
 * `@socket.io/redis-adapter` would replace for horizontal scale (see
 * deployment notes) — no other layer reads them directly.
 */
export class SocketManager {
  private io: SocketIOServer | undefined;
  private readonly socketsByUser = new Map<string, Set<string>>();
  private readonly lastSeen = new Map<string, Date>();

  attach(io: SocketIOServer): void {
    this.io = io;
  }

  /** Registers a socket for a user. Returns true if this was their first (offline → online). */
  register(userId: string, socketId: string): boolean {
    const existing = this.socketsByUser.get(userId);
    if (existing) {
      existing.add(socketId);
      return false;
    }
    this.socketsByUser.set(userId, new Set([socketId]));
    return true;
  }

  /** Removes a socket for a user. Returns true if it was their last (online → offline). */
  unregister(userId: string, socketId: string): boolean {
    const existing = this.socketsByUser.get(userId);
    if (!existing) {
      return false;
    }
    existing.delete(socketId);
    if (existing.size === 0) {
      this.socketsByUser.delete(userId);
      this.lastSeen.set(userId, new Date());
      return true;
    }
    return false;
  }

  touch(userId: string): void {
    this.lastSeen.set(userId, new Date());
  }

  isOnline(userId: string): boolean {
    return this.socketsByUser.has(userId);
  }

  getLastSeen(userId: string): Date | null {
    return this.lastSeen.get(userId) ?? null;
  }

  /** Of the given candidates, which are currently online — for a presence snapshot. */
  filterOnline(userIds: string[]): string[] {
    return userIds.filter((id) => this.socketsByUser.has(id));
  }

  emitToUser(userId: string, event: string, payload: unknown): void {
    this.io?.to(userRoom(userId)).emit(event, payload);
  }

  emitToUsers(userIds: string[], event: string, payload: unknown): void {
    if (!this.io || userIds.length === 0) {
      return;
    }
    this.io.to(userIds.map(userRoom)).emit(event, payload);
  }

  emitToConversation(conversationId: string, event: string, payload: unknown): void {
    this.io?.to(conversationRoom(conversationId)).emit(event, payload);
  }
}

export const socketManager = new SocketManager();
