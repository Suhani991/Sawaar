import rateLimit from 'express-rate-limit';

/**
 * Loose, global rate limit applied to every request in app.ts.
 * Stricter, route-specific limiters (e.g. for /auth/*) are added per-module
 * once those routes exist (see docs/ARCHITECTURE.md § 13 Security Architecture).
 */
export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
  },
});

/**
 * Stricter limiter for brute-force/enumeration-prone auth endpoints
 * (login, forgot-password, resend-verification) — see docs/BACKEND_SPEC.md § 6.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts, please try again later.',
  },
});
