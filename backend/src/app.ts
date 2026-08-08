import express, { type Application } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from '@config/env';
import { globalRateLimiter } from '@middleware/rateLimiter';
import { notFoundHandler } from '@middleware/notFound';
import { errorHandler } from '@middleware/errorHandler';
import routes from '@routes/index';
import { logger } from '@utils/logger';

export function createApp(): Application {
  const app = express();

  app.use(helmet());

  // Registered before every route, and before the body parser, so that even a
  // request that throws during parsing still comes back with CORS headers
  // attached — otherwise the browser reports a bare "CORS error" and hides the
  // real status from the network tab.
  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // No Origin header at all: same-origin navigation, curl, health probes,
        // server-to-server. Nothing to validate, so don't block it.
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) return callback(null, true);

        // The `cors` package's default behaviour on a disallowed origin is to
        // simply omit Access-Control-Allow-Origin and still return 204 to the
        // preflight. The browser then blocks the real request, but the server
        // logs nothing at all — which makes this failure mode genuinely hard
        // to diagnose from the backend side. Log it explicitly instead.
        logger.warn('Blocked a cross-origin request from a disallowed origin', {
          origin,
          allowedOrigins,
          hint: 'If this origin is legitimate, add it to CORS_ORIGIN (comma-separated) in backend/.env and restart.',
        });
        return callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(globalRateLimiter);

  app.use(env.API_PREFIX, routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
