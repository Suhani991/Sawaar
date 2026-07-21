import { describe, it, expect } from 'vitest';
import { SocketManager, userRoom, conversationRoom } from '@socket/socket-manager';

describe('SocketManager presence registry', () => {
  it('flips online on the first socket and offline on the last (multi-tab aware)', () => {
    const manager = new SocketManager();
    expect(manager.isOnline('u1')).toBe(false);

    expect(manager.register('u1', 's1')).toBe(true); // came online
    expect(manager.register('u1', 's2')).toBe(false); // second tab — already online
    expect(manager.isOnline('u1')).toBe(true);

    expect(manager.unregister('u1', 's1')).toBe(false); // still has s2
    expect(manager.isOnline('u1')).toBe(true);

    expect(manager.unregister('u1', 's2')).toBe(true); // last socket — went offline
    expect(manager.isOnline('u1')).toBe(false);
    expect(manager.getLastSeen('u1')).toBeInstanceOf(Date);
  });

  it('filterOnline returns only currently-connected users', () => {
    const manager = new SocketManager();
    manager.register('a', 's1');
    manager.register('c', 's2');
    expect(manager.filterOnline(['a', 'b', 'c']).sort()).toEqual(['a', 'c']);
  });

  it('emit methods no-op safely when no io server is attached', () => {
    const manager = new SocketManager();
    expect(() => manager.emitToUser('u', 'e', {})).not.toThrow();
    expect(() => manager.emitToUsers(['u'], 'e', {})).not.toThrow();
    expect(() => manager.emitToConversation('c', 'e', {})).not.toThrow();
  });

  it('namespaces rooms by kind', () => {
    expect(userRoom('u1')).toBe('user:u1');
    expect(conversationRoom('c1')).toBe('conversation:c1');
  });
});
