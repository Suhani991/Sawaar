import type { NextFunction, Request, Response } from 'express';
import type { ApiErrorResponse } from '@sawaar/shared';
import { ApiError } from '@utils/ApiError';
import { logger } from '@utils/logger';
import { env } from '@config/env';

/**
 * Centralized error handler — the single place an error becomes an HTTP response.
 * Every route is wrapped in asyncHandler, so any thrown/rejected error ends up here.
 */
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ApiError) {
    const body: ApiErrorResponse = {
      success: false,
      message: err.message,
      errors: err.errors,
    };
    res.status(err.statusCode).json(body);
    return;
  }

  logger.error('Unhandled error', {
    message: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  const body: ApiErrorResponse = {
    success: false,
    message: env.NODE_ENV === 'production' ? 'Internal server error' : String(err),
  };
  res.status(500).json(body);
}
