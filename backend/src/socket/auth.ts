import type { Socket, DefaultEventsMap, ExtendedError } from 'socket.io';
import { verifyAccessToken } from '@utils/jwt';

/** Typed per-socket state set by the handshake auth middleware. */
export interface SocketData {
  userId: string;
  role: string;
}

export type AppSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>;

const BEARER_PREFIX = 'Bearer ';

function extractToken(socket: Socket): string | undefined {
  const fromAuth = socket.handshake.auth?.token;
  if (typeof fromAuth === 'string' && fromAuth.length > 0) {
    return fromAuth;
  }
  const header = socket.handshake.headers.authorization;
  if (header?.startsWith(BEARER_PREFIX)) {
    return header.slice(BEARER_PREFIX.length);
  }
  return undefined;
}

/**
 * Socket.io handshake auth — the WebSocket equivalent of authGuard. Verifies
 * the same access token (from `handshake.auth.token`, or a Bearer header) and
 * stamps `socket.data.{userId,role}`. A socket that fails is refused before it
 * can join any room or emit any event.
 */
export function authenticateSocket(socket: AppSocket, next: (err?: ExtendedError) => void): void {
  try {
    const token = extractToken(socket);
    if (!token) {
      next(new Error('Unauthorized: missing token'));
      return;
    }
    const payload = verifyAccessToken(token);
    socket.data.userId = payload.sub;
    socket.data.role = payload.role;
    next();
  } catch {
    next(new Error('Unauthorized: invalid or expired token'));
  }
}
