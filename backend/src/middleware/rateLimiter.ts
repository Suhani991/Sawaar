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

/**
 * Upload endpoints (profile photo/cover, portfolio media) cost real money and
 * bandwidth per call to Cloudinary — a stricter limiter than the global one,
 * looser than auth's, bounds abuse from an already-authenticated account.
 */
export const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many uploads, please try again later.',
  },
});

/**
 * Manual StyleSense retries call a paid external API (Gemini) per request —
 * tighter than uploadRateLimiter since a retry loop costs quota with no
 * Cloudinary bandwidth ceiling to naturally slow it down.
 */
export const aiRetryRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many analysis retries, please try again later.',
  },
});

/**
 * A single TalentMatch generate/refresh call can trigger up to
 * MAX_CANDIDATES_PER_GENERATION Gemini calls internally — much heavier per
 * request than a single StyleSense retry, so this is deliberately the
 * tightest limiter in the app.
 */
export const talentMatchGenerateRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many recommendation generation requests, please try again later.',
  },
});

/**
 * A TrendPulse analyze/refresh triggers one Gemini call plus a full portfolio
 * re-score. Cheaper than a TalentMatch generation (which fans out per
 * candidate) but still an AI call, so it gets its own bound.
 */
export const trendAnalysisRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many trend analysis requests, please try again later.',
  },
});

/**
 * Style Mentor is conversational, so it's the one AI surface a user will invoke
 * repeatedly in a single sitting — the limit is correspondingly higher than the
 * batch epics, but it still exists: every cache *miss* is a paid model call, and
 * chat always misses by nature.
 */
export const mentorRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many Style Mentor requests, please try again later.',
  },
});

/**
 * Post creation can carry Cloudinary media uploads just like portfolio media —
 * same bound as uploadRateLimiter, kept as its own export so the Community
 * Feed's limit can be tuned independently as usage patterns emerge.
 */
export const postCreateRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many posts created, please try again later.',
  },
});

/**
 * Like/bookmark/follow toggles and comments are cheap single-document writes,
 * but still bounded against a scripted engagement-farming loop — much looser
 * than upload/AI limiters since there's no external API cost per call.
 */
export const engagementRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please slow down.',
  },
});

/**
 * REST messaging writes (send message, edit, react). The primary send path is
 * the socket (throttled per-connection by its own token bucket); this bounds
 * the REST fallback + share/edit/react endpoints. Loose, since these are cheap
 * single-document writes with no external API cost.
 */
export const messagingRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many messages, please slow down.',
  },
});

/**
 * Search reads are cheap single-collection queries with no external API
 * cost, like engagementRateLimiter — but a search can touch up to five
 * collections at once (global search) or be typed character-by-character
 * (autocomplete), so this sits a little tighter than engagementRateLimiter's
 * 300/15min to bound that fan-out cost under a scripted scraping loop.
 */
export const searchRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many search requests, please slow down.',
  },
});

/**
 * Analytics dashboard reads are cheap on a cache hit (MetricsAggregatorService's
 * freshness window usually serves a stored document) but a cache miss triggers
 * several aggregation pipelines at once — closer to searchRateLimiter's tier
 * than the AI limiters, since there's no external API cost, just bounding a
 * scripted polling loop from forcing repeated cache misses.
 */
export const analyticsRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many analytics requests, please slow down.',
  },
});

/**
 * Admin Panel traffic — a small, trusted population (admins only, already
 * behind authGuard + roleGuard) doing legitimate high-frequency work
 * (moderation queues, dashboards refreshing). Looser than
 * analyticsRateLimiter's per-designer/recruiter bound, since there's no
 * risk of one abusive end-user account driving this traffic.
 */
export const adminRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many admin requests, please slow down.',
  },
});
