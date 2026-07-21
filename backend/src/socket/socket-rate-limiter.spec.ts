import { describe, it, expect, vi, afterEach } from 'vitest';
import { TokenBucket } from '@socket/socket-rate-limiter';

describe('TokenBucket (socket send throttle)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows up to capacity, then rejects the burst', () => {
    const bucket = new TokenBucket(3, 1);
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(false);
  });

  it('refills over time up to capacity', () => {
    vi.useFakeTimers();
    const bucket = new TokenBucket(2, 5); // capacity 2, 5 tokens/sec
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(false);

    vi.advanceTimersByTime(1000); // +5 tokens, capped at capacity 2
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(false);
  });
});
