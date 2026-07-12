import { z } from 'zod';

/** A MongoDB ObjectId as a route param/body field — reused by every module's
 *  DTOs instead of each one redefining the same regex. */
export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');
