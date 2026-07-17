import { describe, it, expect } from 'vitest';
import { computeTrendingScore } from '@services/feed/trending';

const now = new Date('2026-01-10T12:00:00.000Z');
const zero = { likesCount: 0, commentsCount: 0, bookmarksCount: 0, viewsCount: 0 };

describe('computeTrendingScore', () => {
  it('scores a post with no engagement as zero', () => {
    expect(computeTrendingScore(zero, now, now)).toBe(0);
  });

  it('weighs a comment more than a like', () => {
    const withLike = computeTrendingScore({ ...zero, likesCount: 1 }, now, now);
    const withComment = computeTrendingScore({ ...zero, commentsCount: 1 }, now, now);
    expect(withComment).toBeGreaterThan(withLike);
  });

  it('weighs a view far less than a like', () => {
    const withView = computeTrendingScore({ ...zero, viewsCount: 1 }, now, now);
    const withLike = computeTrendingScore({ ...zero, likesCount: 1 }, now, now);
    expect(withView).toBeLessThan(withLike);
  });

  it('decays an older post relative to an identical newer one', () => {
    const engagement = { likesCount: 10, commentsCount: 5, bookmarksCount: 2, viewsCount: 100 };
    const brandNew = computeTrendingScore(engagement, now, now);
    const oneDayOld = computeTrendingScore(
      engagement,
      new Date(now.getTime() - 24 * 60 * 60 * 1000),
      now,
    );
    expect(oneDayOld).toBeLessThan(brandNew);
  });

  it('lets a highly-engaged older post still outrank a barely-engaged brand-new one', () => {
    const popularButOld = computeTrendingScore(
      { likesCount: 500, commentsCount: 200, bookmarksCount: 100, viewsCount: 5000 },
      new Date(now.getTime() - 48 * 60 * 60 * 1000),
      now,
    );
    const newButQuiet = computeTrendingScore({ ...zero, likesCount: 1 }, now, now);
    expect(popularButOld).toBeGreaterThan(newButQuiet);
  });

  it('never divides by zero for a post created at exactly `now`', () => {
    const score = computeTrendingScore({ ...zero, likesCount: 1 }, now, now);
    expect(Number.isFinite(score)).toBe(true);
    expect(score).toBeGreaterThan(0);
  });

  it('treats a future createdAt (clock skew) as zero age rather than a negative/blown-up score', () => {
    const future = new Date(now.getTime() + 60 * 60 * 1000);
    const score = computeTrendingScore({ ...zero, likesCount: 1 }, future, now);
    expect(Number.isFinite(score)).toBe(true);
    expect(score).toBeGreaterThan(0);
  });

  it('is deterministic — identical input always produces identical output', () => {
    const engagement = { likesCount: 3, commentsCount: 1, bookmarksCount: 0, viewsCount: 20 };
    expect(computeTrendingScore(engagement, now, now)).toBe(
      computeTrendingScore(engagement, now, now),
    );
  });
});
