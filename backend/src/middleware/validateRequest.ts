import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { ApiError } from '@utils/ApiError';

type RequestPart = 'body' | 'query' | 'params';

/**
 * Generic Zod validation middleware. One implementation, reused by every module's
 * validators (auth, portfolio, jobs, ...) instead of hand-rolled checks per route.
 *
 * Validated output is attached to `req.validated[part]` rather than reassigning
 * `req.body`/`req.query`/`req.params` directly — Express 5 makes `req.query` a
 * getter-only accessor, so overwriting it in place would throw.
 */
export function validateRequest(schema: ZodSchema, part: RequestPart = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[part]);

    if (!result.success) {
      const errors: Record<string, string[]> = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || part;
        errors[key] = [...(errors[key] ?? []), issue.message];
      }
      next(ApiError.badRequest('Validation failed', errors));
      return;
    }

    req.validated = { ...req.validated, [part]: result.data };
    next();
  };
}
