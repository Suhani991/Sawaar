import { createContext } from 'react';
import type { Socket } from 'socket.io-client';
import type { PresenceEntry } from '@/types/messaging.types';

export interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  isOnline: (userId: string) => boolean;
  /** Seed presence from a REST snapshot (live events only cover transitions after connect). */
  applyPresence: (entries: PresenceEntry[]) => void;
}

/** Split from the provider component so this file exports only a value (keeps Fast Refresh happy). */
export const SocketContext = createContext<SocketContextValue | undefined>(undefined);
