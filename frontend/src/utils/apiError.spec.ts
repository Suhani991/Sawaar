import { describe, it, expect } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { getApiErrorMessage, isAxiosApiError } from '@utils/apiError';

function createAxiosError(status: number, body: unknown): AxiosError {
  return new AxiosError('Request failed', String(status), undefined, undefined, {
    status,
    statusText: 'Error',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
    data: body,
  });
}

describe('isAxiosApiError', () => {
  it('recognizes a response matching the backend error envelope', () => {
    const error = createAxiosError(400, { success: false, message: 'Validation failed' });
    expect(isAxiosApiError(error)).toBe(true);
  });

  it('rejects a plain Error', () => {
    expect(isAxiosApiError(new Error('boom'))).toBe(false);
  });

  it('rejects an axios error whose body is not our envelope shape', () => {
    const error = createAxiosError(500, 'Internal Server Error');
    expect(isAxiosApiError(error)).toBe(false);
  });
});

describe('getApiErrorMessage', () => {
  it('extracts the backend message', () => {
    const error = createAxiosError(409, { success: false, message: 'Email already exists' });
    expect(getApiErrorMessage(error)).toBe('Email already exists');
  });

  it('falls back to the default message for a non-API error', () => {
    expect(getApiErrorMessage(new Error('network down'), 'Custom fallback')).toBe(
      'Custom fallback',
    );
  });
});
