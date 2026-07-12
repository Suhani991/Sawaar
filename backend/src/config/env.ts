import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  API_PREFIX: z.string().default('/api/v1'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),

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
