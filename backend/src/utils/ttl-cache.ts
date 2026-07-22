/**
 * A minimal in-process TTL cache for read-mostly, tolerably-stale data
 * (autocomplete suggestions, popular searches, suggested filters) — there is
 * no Redis (or any shared cache) in this stack yet. Kept behind a small
 * class, not called directly by name at each call site, so swapping this for
 * a real Redis-backed cache later is a one-file change — the same seam
 * `IRealtimeEmitter` (socket/emitter.ts) plays for the socket transport.
 *
 * Process-local by design: fine for a single-instance deployment; a
 * multi-instance deployment would see one cache per instance (each just
 * independently re-computes on its own misses) rather than a shared cache —
 * a correctness non-issue for data this cheap to recompute, just a missed
 * efficiency opportunity that a real shared cache would close.
 */
export class TtlCache<V> {
  private readonly store = new Map<string, { value: V; expiresAt: number }>();

  constructor(private readonly ttlMs: number) {}

  get(key: string): V | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: V): void {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  async getOrCompute(key: string, compute: () => Promise<V>): Promise<V> {
    const cached = this.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const value = await compute();
    this.set(key, value);
    return value;
  }

  clear(): void {
    this.store.clear();
  }
}
