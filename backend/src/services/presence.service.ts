import type { IConversationMemberRepository } from '@interfaces/conversation-member-repository.interface';
import type { IRealtimeEmitter } from '@interfaces/realtime-emitter.interface';
import { conversationMemberRepository } from '@repositories/conversation-member.repository';
import { socketEmitter } from '@socket/emitter';
import { socketManager, type SocketManager } from '@socket/socket-manager';
import { SERVER_EVENTS, type PresenceBroadcast } from '@socket/events';

export interface PresenceEntry {
  userId: string;
  status: 'online' | 'offline';
  lastSeenAt: string | null;
}

/**
 * Online/offline presence. The registry (who has a live socket) lives in the
 * SocketManager; this service reads it for snapshots and fans presence
 * transitions out to just the people who share a conversation with the user
 * (their `user:` rooms), never a global broadcast.
 */
export class PresenceService {
  constructor(
    private readonly memberRepo: IConversationMemberRepository = conversationMemberRepository,
    private readonly emitter: IRealtimeEmitter = socketEmitter,
    private readonly manager: SocketManager = socketManager,
  ) {}

  getPresence(userIds: string[]): PresenceEntry[] {
    return userIds.map((userId) => ({
      userId,
      status: this.manager.isOnline(userId) ? 'online' : 'offline',
      lastSeenAt: this.manager.getLastSeen(userId)?.toISOString() ?? null,
    }));
  }

  /** Broadcast a presence transition to everyone who shares a conversation with the user. */
  async announce(userId: string, status: 'online' | 'offline'): Promise<void> {
    const partnerIds = await this.memberRepo.listDistinctCoMemberIds(userId);
    if (partnerIds.length === 0) {
      return;
    }
    const event = status === 'online' ? SERVER_EVENTS.USER_ONLINE : SERVER_EVENTS.USER_OFFLINE;
    const payload: PresenceBroadcast = {
      userId,
      status,
      lastSeenAt: status === 'offline' ? new Date().toISOString() : null,
    };
    this.emitter.emitToUsers(partnerIds, event, payload);
  }
}

export const presenceService = new PresenceService();
