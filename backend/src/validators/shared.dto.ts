import { z } from 'zod';

/** A MongoDB ObjectId as a route param/body field — reused by every module's
 *  DTOs instead of each one redefining the same regex. */
export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');

/**
 * The `page`/`limit` pair every paginated endpoint accepts. Spread into a
 * module's query schema rather than re-declared, so the 100-item ceiling is
 * enforced in exactly one place — it was hand-copied into six query schemas
 * before this, where missing the cap on any one of them would have silently
 * allowed unbounded page sizes.
 *
 * `normalizePagination` (utils/pagination.ts) applies the defaults; this only
 * validates the shape.
 */
export const paginationQueryFields = {
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
};

/**
 * The `cursor`/`limit` pair every cursor-paginated feed endpoint accepts —
 * the Community Feed's additive pagination style alongside the offset-based
 * `paginationQueryFields` above (see utils/cursor-pagination.ts). `cursor` is
 * an opaque encoded string, validated for shape only; `decodeCursor` is what
 * actually rejects a malformed one.
 */
export const cursorPaginationQueryFields = {
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
};
