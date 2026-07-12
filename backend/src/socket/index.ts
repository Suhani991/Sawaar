import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '@config/env';
import { logger } from '@utils/logger';

let io: SocketIOServer | undefined;

/**
 * Initializes the Socket.io gateway on top of the existing HTTP server so
 * WebSocket and REST traffic share one listener/port.
 *
 * Intentionally minimal for Sprint 1: connection logging only. JWT handshake
 * auth, personal rooms, and chat/notification events are added in
 * Epic 10 (Messaging) and Epic 11 (Notifications) — see docs/ARCHITECTURE.md § 12.4.
 */
export function initSocket(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN,
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    logger.info('Socket connected', { socketId: socket.id });

    socket.on('disconnect', (reason) => {
      logger.info('Socket disconnected', { socketId: socket.id, reason });
    });
  });

  return io;
}

export function getIO(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.io has not been initialized. Call initSocket() first.');
  }
  return io;
}
