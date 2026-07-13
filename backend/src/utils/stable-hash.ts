import { createHash } from 'node:crypto';

/**
 * A stable fingerprint of an arbitrary JSON-serializable value.
 *
 * Distinct from utils/hash.ts, which is bcrypt password hashing — this is a fast,
 * non-cryptographic-secret content hash used as a *cache key*, never for secrets.
 *
 * Keys are sorted recursively before hashing, so two structurally identical
 * objects always hash the same regardless of property insertion order. Without
 * that, `JSON.stringify` ordering differences would silently invalidate the Style
 * Mentor cache and re-bill every request as a miss.
 */
export function stableHash(value: unknown): string {
  return createHash('sha256').update(stableStringify(value)).digest('hex');
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => `${JSON.stringify(key)}:${stableStringify(v)}`);

  return `{${entries.join(',')}}`;
}
