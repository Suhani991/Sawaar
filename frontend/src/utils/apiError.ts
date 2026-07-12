import { isAxiosError, type AxiosError } from 'axios';
import type { ApiErrorResponse } from '@sawaar/shared';

export type AxiosApiError = AxiosError<ApiErrorResponse>;

/**
 * Narrows an unknown catch-block error to an Axios error whose response body
 * matches our backend's { success: false, message, errors? } envelope —
 * every form's error handling reads `error.response.data.message` through
 * this instead of re-deriving the same narrowing inline each time.
 */
export function isAxiosApiError(error: unknown): error is AxiosApiError {
  return isAxiosError(error) && error.response?.data?.success === false;
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (isAxiosApiError(error)) {
    return error.response?.data.message ?? fallback;
  }
  return fallback;
}
