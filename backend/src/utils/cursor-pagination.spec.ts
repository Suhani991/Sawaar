import { describe, it, expect } from 'vitest';
import {
  buildCursorPage,
  decodeCursor,
  encodeCursor,
  normalizeCursorPagination,
} from '@utils/cursor-pagination';

describe('encodeCursor / decodeCursor', () => {
  it('round-trips a cursor payload exactly', () => {
    const payload = { sortValue: 1700000000000, id: '507f1f77bcf86cd799439011' };
    expect(decodeCursor(encodeCursor(payload))).toEqual(payload);
  });

  it('rejects a malformed cursor as a 400, not a crash', () => {
    expect(() => decodeCursor('not-base64-json')).toThrow(/Invalid pagination cursor/);
  });

  it('rejects a validly-encoded but wrong-shaped cursor', () => {
    const wrongShape = Buffer.from(JSON.stringify({ foo: 'bar' })).toString('base64url');
    expect(() => decodeCursor(wrongShape)).toThrow(/Invalid pagination cursor/);
  });
});

describe('normalizeCursorPagination', () => {
  it('defaults limit to 20 and cursor to null when omitted', () => {
    const result = normalizeCursorPagination({});
    expect(result.limit).toBe(20);
    expect(result.cursor).toBeNull();
  });

  it('caps limit at 50', () => {
    expect(normalizeCursorPagination({ limit: 500 }).limit).toBe(50);
  });

  it('floors limit at 1', () => {
    expect(normalizeCursorPagination({ limit: -5 }).limit).toBe(1);
  });

  it('decodes a provided cursor', () => {
    const cursor = encodeCursor({ sortValue: 42, id: 'abc' });
    expect(normalizeCursorPagination({ cursor }).cursor).toEqual({ sortValue: 42, id: 'abc' });
  });
});

describe('buildCursorPage', () => {
  const rows = [{ id: '1', v: 30 }, { id: '2', v: 20 }, { id: '3', v: 10 }];
  const getSortValue = (r: { id: string; v: number }) => r.v;
  const getId = (r: { id: string; v: number }) => r.id;

  it('reports hasMore=false and nextCursor=null when there is no extra row', () => {
    const result = buildCursorPage(rows, 3, getSortValue, getId);
    expect(result.hasMore).toBe(false);
    expect(result.nextCursor).toBeNull();
    expect(result.items).toHaveLength(3);
  });

  it('slices to `limit` and derives a next cursor when an extra row was fetched', () => {
    const result = buildCursorPage(rows, 2, getSortValue, getId);
    expect(result.hasMore).toBe(true);
    expect(result.items).toHaveLength(2);
    expect(decodeCursor(result.nextCursor!)).toEqual({ sortValue: 20, id: '2' });
  });

  it('handles an empty page', () => {
    const result = buildCursorPage([], 20, getSortValue, getId);
    expect(result.items).toEqual([]);
    expect(result.hasMore).toBe(false);
    expect(result.nextCursor).toBeNull();
  });
});
