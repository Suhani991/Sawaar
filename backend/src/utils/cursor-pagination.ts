import { ApiError } from '@utils/ApiError';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

/** The sort value + tie-breaking id a cursor encodes. `sortValue` is a number
 *  (a timestamp in ms, or a trending score) so cursors compare cheaply. */
export interface CursorPayload {
  sortValue: number;
  id: string;
}

/**
 * Opaque cursor encode/decode for feed-shaped listings.
 *
 * Why cursor over offset here specifically: a feed's "page 2" under offset
 * pagination means "skip N docs" — expensive at depth, and unstable, since a
 * new post inserted between requests shifts every subsequent page sideways
 * mid-scroll. A cursor instead says "give me everything after this exact
 * (sortValue, id) pair," which is index-servable and never shifts regardless
 * of concurrent writes. Every other module's page/limit listings are
 * unaffected — this is additive, not a replacement.
 */
export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

export function decodeCursor(cursor: string): CursorPayload {
  try {
    const decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as unknown;
    if (
      typeof decoded === 'object' &&
      decoded !== null &&
      typeof (decoded as CursorPayload).sortValue === 'number' &&
      typeof (decoded as CursorPayload).id === 'string'
    ) {
      return decoded as CursorPayload;
    }
    throw new Error('malformed cursor shape');
  } catch {
    throw ApiError.badRequest('Invalid pagination cursor');
  }
}

export interface NormalizedCursorPagination {
  cursor: CursorPayload | null;
  /** Always fetched as limit+1 by the caller, to derive hasMore without a separate count query. */
  limit: number;
}

export function normalizeCursorPagination(query: {
  cursor?: string;
  limit?: number;
}): NormalizedCursorPagination {
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(query.limit) || DEFAULT_LIMIT));
  const cursor = query.cursor ? decodeCursor(query.cursor) : null;
  return { cursor, limit };
}

/**
 * The Mongo filter for "everything strictly after this cursor" on a
 * descending (newest/highest-first) listing. Compares on `(field, _id)` as a
 * pair, not `field` alone — two documents can share the same millisecond
 * timestamp (or, for trending, the same score), and comparing only the first
 * component would skip or duplicate rows at the exact tie. `_id` is a
 * reliable, always-unique tiebreaker already present on every document.
 */
export function cursorFilterDesc(
  cursor: CursorPayload | null,
  field: string,
  toFieldValue: (sortValue: number) => unknown = (v) => v,
): Record<string, unknown> {
  if (!cursor) {
    return {};
  }
  const value = toFieldValue(cursor.sortValue);
  return {
    $or: [{ [field]: { $lt: value } }, { [field]: value, _id: { $lt: cursor.id } }],
  };
}

/** Same as cursorFilterDesc but for an ascending (oldest-first) listing, e.g. reply threads. */
export function cursorFilterAsc(
  cursor: CursorPayload | null,
  field: string,
  toFieldValue: (sortValue: number) => unknown = (v) => v,
): Record<string, unknown> {
  if (!cursor) {
    return {};
  }
  const value = toFieldValue(cursor.sortValue);
  return {
    $or: [{ [field]: { $gt: value } }, { [field]: value, _id: { $gt: cursor.id } }],
  };
}

/**
 * Given `limit + 1` rows fetched (the caller's over-fetch-by-one trick) and a
 * function to read each row's sort value, slices to `limit` and derives the
 * next cursor / hasMore without an extra count query.
 */
export function buildCursorPage<T>(
  rows: T[],
  limit: number,
  getSortValue: (row: T) => number,
  getId: (row: T) => string,
): { items: T[]; nextCursor: string | null; hasMore: boolean } {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];
  const nextCursor = hasMore && last ? encodeCursor({ sortValue: getSortValue(last), id: getId(last) }) : null;
  return { items, nextCursor, hasMore };
}
