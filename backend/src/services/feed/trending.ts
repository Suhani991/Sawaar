/**
 * Deterministic, explainable trending score — the same "auditable weighted
 * formula" philosophy as TalentMatch/TrendPulse, not an AI call (a feed is
 * requested far too often to spend a model call per request).
 *
 * Formula: weighted engagement over a gravity-decayed age, Hacker-News-style —
 * a popular old post decays rather than being instantly buried by a brand-new
 * one with a single like.
 *
 *   score = (likes*2 + comments*3 + bookmarks*2 + views*0.1) / (hoursSincePost + 2)^1.5
 *
 * Weights: comments (3) outweigh likes/bookmarks (2) — a comment is a stronger
 * engagement signal than a tap. Views (0.1) are a weak signal (passive), included
 * only to break ties between otherwise-equal posts. The "+2" gravity offset
 * keeps a brand-new post (0 hours old) from dividing by a near-zero denominator
 * and producing an artificially explosive score.
 */
export interface EngagementCounts {
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  viewsCount: number;
}

const WEIGHTS = { likes: 2, comments: 3, bookmarks: 2, views: 0.1 } as const;
const GRAVITY_OFFSET_HOURS = 2;
const GRAVITY_EXPONENT = 1.5;

export function computeTrendingScore(engagement: EngagementCounts, createdAt: Date, now: Date = new Date()): number {
  const rawScore =
    engagement.likesCount * WEIGHTS.likes +
    engagement.commentsCount * WEIGHTS.comments +
    engagement.bookmarksCount * WEIGHTS.bookmarks +
    engagement.viewsCount * WEIGHTS.views;

  const hoursSincePost = Math.max(0, (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60));
  const gravity = Math.pow(hoursSincePost + GRAVITY_OFFSET_HOURS, GRAVITY_EXPONENT);

  return rawScore / gravity;
}

/**
 * Re-reads a post's current counters and writes its recomputed trending
 * score — called after every engagement write (like/comment/bookmark from
 * InteractionService, view/share from PostService) so trendingScore never
 * drifts from the counters it's derived from. A missing post is a no-op:
 * the caller (already holding the post) triggered this as a side effect,
 * not the primary operation.
 */
export async function refreshPostTrendingScore(
  postRepo: { findById: (id: string) => Promise<{ createdAt: Date } & EngagementCounts | null>; setTrendingScore: (id: string, score: number) => Promise<void> },
  postId: string,
  now: Date = new Date(),
): Promise<void> {
  const post = await postRepo.findById(postId);
  if (!post) {
    return;
  }
  const score = computeTrendingScore(post, post.createdAt, now);
  await postRepo.setTrendingScore(postId, score);
}
