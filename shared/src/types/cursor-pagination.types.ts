/**
 * Cursor pagination for feed-shaped listings (Post feeds, Comment threads) —
 * additive alongside PaginatedResult (page/limit), which every other module
 * keeps using unchanged. A cursor is an opaque, base64-encoded token; the
 * client never inspects it, only round-trips it as `nextCursor` on the next
 * request. See backend/src/utils/cursor-pagination.ts for the encode/decode
 * implementation and why feeds specifically need this over offset paging.
 */
export interface CursorPaginationQuery {
  cursor?: string;
  limit?: number;
}

export interface CursorPaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}
