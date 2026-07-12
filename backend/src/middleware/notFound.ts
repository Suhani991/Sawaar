import type { Request, Response } from 'express';
import { ApiError } from '@utils/ApiError';
import { errorHandler } from '@middleware/errorHandler';

export function notFoundHandler(req: Request, res: Response): void {
  errorHandler(
    ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`),
    req,
    res,
    () => {},
  );
}
