import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer, type DefaultEventsMap } from 'socket.io';
import { env } from '@config/env';
import { logger } from '@utils/logger';
import { presenceService } from '@services/presence.service';
import { socketManager, userRoom } from '@socket/socket-manager';
import { authenticateSocket, type AppSocket, type SocketData } from '@socket/auth';
import { CLIENT_EVENTS } from '@socket/events';
import { ackOk, type Ack } from '@socket/handlers/ack';
import { registerMessageHandlers } from '@socket/handlers/message.handler';
import { registerConversationHandlers } from '@socket/handlers/conversation.handler';
import { registerTypingHandlers } from '@socket/handlers/typing.handler';

type AppServer = SocketIOServer<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>;

let io: AppServer | undefined;

/**
 * The realtime gateway (Sprint 12 — Messaging). Shares the HTTP server/port
 * with REST, authenticates every socket at the handshake, then per connection:
 * joins the user's personal room, flips presence online, wires the message /
 * conversation / typing handlers, and reverses all of that on disconnect.
 */
export function initSocket(httpServer: HttpServer): AppServer {
  io = new SocketIOServer<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    },
  });

  socketManager.attach(io);
  io.use(authenticateSocket);
  io.on('connection', (socket) => onConnection(socket));

  return io;
}

function onConnection(socket: AppSocket): void {
  const userId = socket.data.userId;
  logger.info('Socket connected', { socketId: socket.id, userId });

  void socket.join(userRoom(userId));
  const cameOnline = socketManager.register(userId, socket.id);
  if (cameOnline) {
    void presenceService.announce(userId, 'online');
  }

  registerMessageHandlers(socket);
  registerConversationHandlers(socket);
  registerTypingHandlers(socket);

  socket.on(CLIENT_EVENTS.HEARTBEAT, (_payload: unknown, ack: Ack) => {
    socketManager.touch(userId);
    ackOk(ack);
  });

  socket.on('disconnect', (reason) => {
    logger.info('Socket disconnected', { socketId: socket.id, userId, reason });
    const wentOffline = socketManager.unregister(userId, socket.id);
    if (wentOffline) {
      void presenceService.announce(userId, 'offline');
    }
  });
}

export function getIO(): AppServer {
  if (!io) {
    throw new Error('Socket.io has not been initialized. Call initSocket() first.');
  }
  return io;
}
