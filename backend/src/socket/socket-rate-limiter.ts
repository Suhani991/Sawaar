/**
 * A per-socket token bucket, the socket-transport counterpart to the REST
 * express-rate-limit middleware. Bounds a flood of `sendMessage` events from a
 * single connection (spam protection) without a shared store — each socket
 * carries its own bucket, discarded on disconnect.
 */
export class TokenBucket {
  private tokens: number;
  private lastRefill: number;

  constructor(
    private readonly capacity: number,
    private readonly refillPerSecond: number,
  ) {
    this.tokens = capacity;
    this.lastRefill = Date.now();
  }

  /** Consume one token; returns false when the bucket is empty (caller should reject). */
  tryConsume(): boolean {
    const now = Date.now();
    const elapsedSeconds = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(this.capacity, this.tokens + elapsedSeconds * this.refillPerSecond);
    this.lastRefill = now;
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return true;
    }
    return false;
  }
}

/** Burst of 15 messages, refilling at 5/sec — generous for typing, tight against scripted floods. */
export const MESSAGE_BUCKET_CAPACITY = 15;
export const MESSAGE_BUCKET_REFILL_PER_SECOND = 5;
