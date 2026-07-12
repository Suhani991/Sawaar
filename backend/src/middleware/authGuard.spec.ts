import { describe, it, expect, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { authGuard } from '@middleware/authGuard';
import { signAccessToken } from '@utils/jwt';
import { UserRole } from '@sawaar/shared';

function createMockRequest(headers: Record<string, string> = {}): Request {
  return { headers } as unknown as Request;
}

describe('authGuard', () => {
  it('sets req.user and calls next() with no error for a valid bearer token', () => {
    const token = signAccessToken({ sub: 'user-1', role: UserRole.DESIGNER });
    const req = createMockRequest({ authorization: `Bearer ${token}` });
    const next = vi.fn();

    authGuard(req, {} as Response, next as NextFunction);

    expect(req.user).toEqual({ id: 'user-1', role: UserRole.DESIGNER });
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects with 401 when the Authorization header is missing', () => {
    const req = createMockRequest();
    const next = vi.fn();

    authGuard(req, {} as Response, next as NextFunction);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
    expect(req.user).toBeUndefined();
  });

  it('rejects with 401 when the header is present but not a Bearer token', () => {
    const req = createMockRequest({ authorization: 'Basic somecredentials' });
    const next = vi.fn();

    authGuard(req, {} as Response, next as NextFunction);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('rejects with 401 for a malformed/invalid token', () => {
    const req = createMockRequest({ authorization: 'Bearer not-a-real-token' });
    const next = vi.fn();

    authGuard(req, {} as Response, next as NextFunction);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });
});
