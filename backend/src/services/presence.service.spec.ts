import { describe, it, expect, vi } from 'vitest';
import { PresenceService } from '@services/presence.service';
import { SocketManager } from '@socket/socket-manager';
import { SERVER_EVENTS } from '@socket/events';
import { createMockMemberRepo, createMockEmitter } from '@services/messaging/test-mocks';

describe('PresenceService', () => {
  it('reports online/offline snapshots from the socket registry', () => {
    const manager = new SocketManager();
    manager.register('online-user', 'socket-1');
    const service = new PresenceService(createMockMemberRepo(), createMockEmitter(), manager);

    const snapshot = service.getPresence(['online-user', 'offline-user']);
    expect(snapshot).toEqual([
      expect.objectContaining({ userId: 'online-user', status: 'online' }),
      expect.objectContaining({ userId: 'offline-user', status: 'offline' }),
    ]);
  });

  it('announces a transition only to users who share a conversation', async () => {
    const memberRepo = createMockMemberRepo({
      listDistinctCoMemberIds: vi.fn().mockResolvedValue(['partner-1', 'partner-2']),
    });
    const emitter = createMockEmitter();
    const service = new PresenceService(memberRepo, emitter, new SocketManager());

    await service.announce('me', 'online');
    expect(emitter.emitToUsers).toHaveBeenCalledWith(
      ['partner-1', 'partner-2'],
      SERVER_EVENTS.USER_ONLINE,
      expect.objectContaining({ userId: 'me', status: 'online' }),
    );
  });

  it('does not emit when the user has no conversation partners', async () => {
    const emitter = createMockEmitter();
    const service = new PresenceService(createMockMemberRepo(), emitter, new SocketManager());
    await service.announce('lonely', 'offline');
    expect(emitter.emitToUsers).not.toHaveBeenCalled();
  });
});
