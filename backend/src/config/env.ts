import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  API_PREFIX: z.string().default('/api/v1'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),

  // Startup DB-connect retry policy.
  //
  // `0` means "retry forever" and is the development default: a dev machine's
  // database is routinely stopped and restarted underneath a running server
  // (Docker Desktop quitting, a laptop waking from sleep), and giving up turns
  // that recoverable blip into a dead backend — nodemon does NOT restart a
  // process that exits non-zero, it just prints "app crashed - waiting for
  // file changes" and idles until someone edits a file.
  //
  // Production keeps a bounded budget so a genuinely misconfigured URI fails
  // loudly and lets the orchestrator restart/alert, rather than hanging a
  // deploy or a CI run forever.
  DB_CONNECT_MAX_ATTEMPTS: z.coerce
    .number()
    .int()
    .min(0)
    .default(() => (process.env.NODE_ENV === 'production' ? 10 : 0)),
  DB_CONNECT_INITIAL_DELAY_MS: z.coerce.number().int().positive().default(1000),
  DB_CONNECT_MAX_DELAY_MS: z.coerce.number().int().positive().default(15000),
  // Per-attempt ceiling. The driver's own default is 30s, which would make
  // backoff meaningless (one attempt would outlast the whole retry budget),
  // so each attempt is deliberately made to fail fast and retry instead.
  DB_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),

  JWT_ACCESS_SECRET: z.string().min(1, 'JWT_ACCESS_SECRET is required'),
  JWT_REFRESH_SECRET: z.string().min(1, 'JWT_REFRESH_SECRET is required'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // Frontend origin used to build links inside emails (verification, password reset)
  CLIENT_URL: z.string().default('http://localhost:5173'),

  // Refresh token is delivered as an httpOnly cookie, not in the JSON body —
  // see docs/BACKEND_SPEC.md § 6. Kept in sync with JWT_REFRESH_EXPIRY by default.
  REFRESH_TOKEN_COOKIE_NAME: z.string().default('sawaar_refresh_token'),
  REFRESH_TOKEN_COOKIE_MAX_AGE_DAYS: z.coerce.number().int().positive().default(7),

  EMAIL_VERIFICATION_TOKEN_EXPIRY_MINUTES: z.coerce
    .number()
    .int()
    .positive()
    .default(60 * 24),
  PASSWORD_RESET_TOKEN_EXPIRY_MINUTES: z.coerce.number().int().positive().default(30),

  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),

  // StyleSense AI (Epic 4) — see backend/src/services/ai/gemini-vision.service.ts.
  // Optional at the env-parsing level so the app still boots without it (analysis
  // then always fails closed, per the "upload must still succeed" requirement).
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.0-flash'),
  AI_ANALYSIS_MAX_RETRIES: z.coerce.number().int().min(0).default(2),
  AI_ANALYSIS_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
});

function loadEnv() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    console.error(`Invalid environment configuration:\n${formatted}`);
    process.exit(1);
  }

  return parsed.data;
}

export const env = loadEnv();
export type Env = typeof env;
