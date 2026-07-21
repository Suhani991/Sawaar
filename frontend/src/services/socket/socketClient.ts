import { io, type Socket } from 'socket.io-client';
import { ENV } from '@constants/env.constants';
import { getAccessToken } from '@services/tokenStore';

/**
 * The single socket.io client instance. Created lazily and reused; the auth
 * callback runs on every (re)connect so a refreshed access token is always
 * used — reconnection after a drop re-authenticates with the latest token.
 * Kept out of React (like tokenStore) so the connection survives re-renders.
 */
let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(ENV.SOCKET_URL, {
      autoConnect: false,
      transports: ['websocket'],
      auth: (cb) => cb({ token: getAccessToken() ?? '' }),
    });
  }
  return socket;
}

export function connectSocket(): Socket {
  const instance = getSocket();
  if (!instance.connected) {
    instance.connect();
  }
  return instance;
}

export function disconnectSocket(): void {
  socket?.disconnect();
}
