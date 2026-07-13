import { describe, it, expect } from 'vitest';
import { stableHash } from '@utils/stable-hash';

describe('stableHash', () => {
  it('is stable across property insertion order — the Style Mentor cache depends on it', () => {
    const a = { score: 80, name: 'Ada', tags: ['linen', 'silk'] };
    const b = { tags: ['linen', 'silk'], name: 'Ada', score: 80 };
    expect(stableHash(a)).toBe(stableHash(b));
  });

  it('is stable for nested objects regardless of key order', () => {
    const a = { trend: { band: 'strong', score: 90 }, skills: ['a'] };
    const b = { skills: ['a'], trend: { score: 90, band: 'strong' } };
    expect(stableHash(a)).toBe(stableHash(b));
  });

  it('changes when any value changes — so stale advice is never served', () => {
    const base = { score: 80, tags: ['linen'] };
    expect(stableHash(base)).not.toBe(stableHash({ score: 81, tags: ['linen'] }));
    expect(stableHash(base)).not.toBe(stableHash({ score: 80, tags: ['silk'] }));
  });

  it('respects array order (a reordered portfolio is a different context)', () => {
    expect(stableHash(['a', 'b'])).not.toBe(stableHash(['b', 'a']));
  });

  it('distinguishes null from missing and from empty string', () => {
    expect(stableHash({ a: null })).not.toBe(stableHash({ a: '' }));
    expect(stableHash({ a: null })).not.toBe(stableHash({}));
  });

  it('handles primitives and empty structures without throwing', () => {
    expect(stableHash(null)).toHaveLength(64);
    expect(stableHash({})).toHaveLength(64);
    expect(stableHash([])).toHaveLength(64);
  });
});
