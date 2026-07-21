import http from 'http';
import { env } from '@config/env';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from '@database/index';
import { initSocket } from '@socket/index';
import { trendDatasetService } from '@services/trend-dataset.service';
import { initNotificationListeners } from '@services/notifications/notification-listeners';
import { logger } from '@utils/logger';

async function bootstrap(): Promise<void> {
  await connectDatabase();

  // Idempotent — publishes the built-in curated trend set on a fresh database so
  // TrendPulse has a reference to score against. A no-op once seeded.
  await trendDatasetService.seed();

  const app = createApp();
  const httpServer = http.createServer(app);

  initSocket(httpServer);
  initNotificationListeners();

  const server = httpServer.listen(env.PORT, () => {
    logger.info(`SAWAAR API listening on port ${env.PORT}`, {
      env: env.NODE_ENV,
      apiPrefix: env.API_PREFIX,
    });
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received — shutting down gracefully`);
    server.close(async () => {
      await disconnectDatabase();
      logger.info('Shutdown complete');
      process.exit(0);
    });

    // Force-exit if graceful shutdown hangs (e.g. a stuck connection)
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', { reason });
  });

  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception', { message: error.message, stack: error.stack });
    process.exit(1);
  });
}

bootstrap().catch((error) => {
  logger.error('Failed to start server', { error });
  process.exit(1);
});
