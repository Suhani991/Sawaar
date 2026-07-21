import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Socket } from 'socket.io-client';
import { useAuth } from '@hooks/useAuth';
import { connectSocket, disconnectSocket } from '@services/socket/socketClient';
import { CLIENT_EVENTS, SERVER_EVENTS } from '@services/socket/events';
import { SocketContext, type SocketContextValue } from '@contexts/SocketContextBase';
import type { PresenceBroadcast, PresenceEntry } from '@/types/messaging.types';

const HEARTBEAT_INTERVAL_MS = 25_000;

/**
 * Owns the socket connection lifecycle, tying it to auth: connect once the user
 * is authenticated, disconnect on logout. Tracks live presence (online/offline
 * events) and pings a heartbeat so the server can reap dead presence. Feature
 * components consume `socket` from here and attach their own event listeners.
 */
export function SocketProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      disconnectSocket();
      setSocket(null);
      setIsConnected(false);
      setOnlineUserIds(new Set());
      return;
    }

    const instance = connectSocket();
    setSocket(instance);

    const onConnect = (): void => setIsConnected(true);
    const onDisconnect = (): void => setIsConnected(false);
    const onOnline = (payload: PresenceBroadcast): void =>
      setOnlineUserIds((prev) => new Set(prev).add(payload.userId));
    const onOffline = (payload: PresenceBroadcast): void =>
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.delete(payload.userId);
        return next;
      });

    instance.on('connect', onConnect);
    instance.on('disconnect', onDisconnect);
    instance.on(SERVER_EVENTS.USER_ONLINE, onOnline);
    instance.on(SERVER_EVENTS.USER_OFFLINE, onOffline);

    return () => {
      instance.off('connect', onConnect);
      instance.off('disconnect', onDisconnect);
      instance.off(SERVER_EVENTS.USER_ONLINE, onOnline);
      instance.off(SERVER_EVENTS.USER_OFFLINE, onOffline);
    };
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (!isConnected || !socket) {
      return;
    }
    heartbeatRef.current = setInterval(() => socket.emit(CLIENT_EVENTS.HEARTBEAT), HEARTBEAT_INTERVAL_MS);
    return () => {
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
      }
    };
  }, [isConnected, socket]);

  const applyPresence = useCallback((entries: PresenceEntry[]): void => {
    setOnlineUserIds((prev) => {
      const next = new Set(prev);
      for (const entry of entries) {
        if (entry.status === 'online') {
          next.add(entry.userId);
        } else {
          next.delete(entry.userId);
        }
      }
      return next;
    });
  }, []);

  const isOnline = useCallback((userId: string) => onlineUserIds.has(userId), [onlineUserIds]);

  const value = useMemo<SocketContextValue>(
    () => ({ socket, isConnected, isOnline, applyPresence }),
    [socket, isConnected, isOnline, applyPresence],
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}
