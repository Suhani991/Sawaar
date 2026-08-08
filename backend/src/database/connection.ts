import mongoose from 'mongoose';
import { env } from '@config/env';
import { logger } from '@utils/logger';

mongoose.set('strictQuery', true);

/**
 * Connection-level event listeners are attached exactly once, at module load,
 * rather than inside `connectDatabase()`.
 *
 * They used to be registered inside that function, which was harmless while
 * it was only ever called once — but the retry loop below calls
 * `mongoose.connect()` repeatedly, and re-registering on every attempt would
 * stack duplicate listeners (N copies of each log line, and eventually
 * Node's MaxListenersExceededWarning). Registering here makes the count
 * independent of how many attempts it takes.
 */
mongoose.connection.on('connected', () => {
  logger.info('MongoDB connection established');
});

mongoose.connection.on('error', (error: unknown) => {
  logger.error('MongoDB connection error', { error: describeMongoError(error) });
});

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB connection disconnected');
});

mongoose.connection.on('reconnected', () => {
  logger.info('MongoDB reconnected');
});

/**
 * Mongoose's `MongoServerSelectionError` serializes into ~1KB of nested
 * topology state (every server's wire version, election id, heartbeat
 * config, …). Logging that raw buries the one line that matters — the
 * connection refusal — and made the previous startup failure genuinely hard
 * to read. This pulls out just the actionable part.
 */
function describeMongoError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);

  // `MongoServerSelectionError.message` is already the useful summary, e.g.
  // "connect ECONNREFUSED 127.0.0.1:27017" — the noise is all in its fields.
  return error.message;
}

/** Host:port only — never log `MONGO_URI` directly, it carries credentials. */
function safeTarget(uri: string): string {
  try {
    const { host, pathname } = new URL(uri);
    return `${host}${pathname}`;
  } catch {
    return '(unparseable MONGO_URI)';
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Connects to MongoDB, retrying with exponential backoff before giving up.
 *
 * The previous implementation called `mongoose.connect()` once and let the
 * rejection propagate, which `server.ts` turned into `process.exit(1)`.
 * Under nodemon that is fatal in a way that isn't obvious: nodemon does not
 * auto-restart a crashed process — it prints "app crashed - waiting for file
 * changes before starting..." and idles. So a Mongo that was merely *slow*
 * (Docker Desktop still starting) left the backend permanently dead until
 * someone edited a file, which is exactly the "backend keeps dying" symptom.
 *
 * Retrying turns that transient condition into a recoverable one: the server
 * waits for the database to appear instead of dying the instant it's absent.
 *
 * `DB_CONNECT_MAX_ATTEMPTS = 0` (the development default) means retry
 * forever, so a database that goes away mid-session — Docker Desktop being
 * quit, a laptop resuming from sleep — is survivable rather than fatal. A
 * bounded budget (the production default) still exists so a genuinely
 * misconfigured URI fails loudly instead of hanging a deploy.
 */
export async function connectDatabase(): Promise<void> {
  const target = safeTarget(env.MONGO_URI);
  const configured = env.DB_CONNECT_MAX_ATTEMPTS;
  const isUnlimited = configured === 0;
  const budgetLabel = isUnlimited ? '∞' : String(configured);

  for (let attempt = 1; isUnlimited || attempt <= configured; attempt++) {
    try {
      logger.info('Connecting to MongoDB', { target, attempt, maxAttempts: budgetLabel });

      await mongoose.connect(env.MONGO_URI, {
        serverSelectionTimeoutMS: env.DB_SERVER_SELECTION_TIMEOUT_MS,
      });

      return;
    } catch (error) {
      const reason = describeMongoError(error);

      if (!isUnlimited && attempt === configured) {
        logger.error(
          `Could not reach MongoDB at ${target} after ${configured} attempts — giving up`,
          {
            reason,
            hint: 'Is MongoDB running? For local dev: `docker compose up mongo -d`. Also check MONGO_URI in backend/.env.',
          },
        );
        throw new Error(`MongoDB connection failed after ${configured} attempts: ${reason}`);
      }

      // Exponential backoff, capped — 1s, 2s, 4s, 8s, 15s, 15s, …
      const delayMs = Math.min(
        env.DB_CONNECT_INITIAL_DELAY_MS * 2 ** (attempt - 1),
        env.DB_CONNECT_MAX_DELAY_MS,
      );

      logger.warn(
        `MongoDB not reachable at ${target} (attempt ${attempt}/${budgetLabel}) — retrying in ${delayMs}ms`,
        {
          reason,
          // Surfaced on the first failure only: repeating the full remedy on
          // every retry buries the one line that changes between attempts.
          ...(attempt === 1
            ? { hint: 'Waiting for the database. For local dev: `docker compose up mongo -d`.' }
            : {}),
        },
      );

      await sleep(delayMs);
    }
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  logger.info('MongoDB connection closed');
}
