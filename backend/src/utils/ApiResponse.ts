import type { Response } from 'express';
import type { ApiSuccessResponse } from '@sawaar/shared';

export class ApiResponse {
  static send<T>(res: Response, statusCode: number, message: string, data: T): Response {
    const body: ApiSuccessResponse<T> = { success: true, message, data };
    return res.status(statusCode).json(body);
  }

  static ok<T>(res: Response, data: T, message = 'Success'): Response {
    return ApiResponse.send(res, 200, message, data);
  }

  static created<T>(res: Response, data: T, message = 'Created'): Response {
    return ApiResponse.send(res, 201, message, data);
  }

  static noContent(res: Response): Response {
    return res.status(204).send();
  }
}
