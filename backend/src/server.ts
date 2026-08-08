import http from 'http';
import { env } from '@config/env';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from '@database/index';
import { initSocket } from '@socket/index';
import { isCloudinaryConfigured, missingCloudinaryVars } from '@config/cloudinary';
import { trendDatasetService } from '@services/trend-dataset.service';
import { initNotificationListeners } from '@services/notifications/notification-listeners';
import { logger } from '@utils/logger';

/**
 * Registered at module scope, before any async work begins.
 *
 * These used to live inside `bootstrap()`, *after* `await connectDatabase()`
 * — which left the entire database-connection window (potentially tens of
 * seconds) with no global handlers attached at all. Anything that threw or
 * rejected in that window died with Node's default behaviour and no
 * structured log, making startup failures far harder to diagnose than they
 * needed to be. Installing them first closes that gap.
 */
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', {
    reason: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
  });
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { message: error.message, stack: error.stack });
  process.exit(1);
});

async function bootstrap(): Promise<void> {
  const startedAt = Date.now();
  logger.info('[1/6] Environment loaded', {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    apiPrefix: env.API_PREFIX,
  });

  // Blocks (with retry/backoff) until Mongo is reachable. Everything below
  // this line assumes a live connection, so it deliberately stays first.
  logger.info('[2/6] Connecting to database…');
  await connectDatabase();

  logger.info('[3/6] Checking media storage configuration');
  if (isCloudinaryConfigured()) {
    logger.info('Cloudinary configured — image uploads enabled');
  } else {
    // Deliberately not fatal: only media upload depends on Cloudinary, and
    // the rest of the API is perfectly usable without it.
    logger.warn(
      'Cloudinary is not configured — image uploads (profile photo/cover, portfolio media, attachments) will be rejected with a 503 until this is set',
      { missing: missingCloudinaryVars(), envFile: 'backend/.env' },
    );
  }

  // Idempotent — publishes the built-in curated trend set on a fresh database so
  // TrendPulse has a reference to score against. A no-op once seeded.
  logger.info('[4/6] Seeding trend dataset (idempotent)');
  await trendDatasetService.seed();

  logger.info('[5/6] Initialising HTTP app, sockets and event listeners');
  const app = createApp();
  const httpServer = http.createServer(app);

  initSocket(httpServer);
  initNotificationListeners();

  const server = httpServer.listen(env.PORT, () => {
    logger.info(`[6/6] SAWAAR API listening on port ${env.PORT}`, {
      env: env.NODE_ENV,
      apiPrefix: env.API_PREFIX,
      startupMs: Date.now() - startedAt,
    });
  });

  // A port collision surfaces here rather than as a throw, so it needs its
  // own handler — otherwise it reaches `uncaughtException` as a bare stack.
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      logger.error(
        `Port ${env.PORT} is already in use — another backend instance is probably still running`,
        { hint: 'Stop the other process, or set a different PORT in backend/.env.' },
      );
    } else {
      logger.error('HTTP server error', { message: error.message, code: error.code });
    }
    process.exit(1);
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
}

bootstrap().catch((error: unknown) => {
  logger.error('Failed to start server', {
    reason: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
