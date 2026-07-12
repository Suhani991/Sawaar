import axios from 'axios';
import { ENV } from '@constants/env.constants';

/**
 * In-memory access token, never persisted to localStorage/sessionStorage —
 * only the httpOnly refresh cookie survives a reload (see docs/API_AUTH.md).
 * Kept in its own module (not inside AuthContext) so axiosClient's
 * interceptors can read/write it without importing React at all.
 */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

let refreshPromise: Promise<string | null> | null = null;

/**
 * Deduplicated: if several requests 401 at once, only one /auth/refresh call
 * is made and every caller awaits the same promise.
 */
export function refreshAccessToken(): Promise<string | null> {
  refreshPromise ??= performRefresh().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

async function performRefresh(): Promise<string | null> {
  try {
    // A plain axios call, not axiosClient — going through axiosClient's own
    // response interceptor here would recurse.
    const response = await axios.post<{ data: { accessToken: string } }>(
      `${ENV.API_BASE_URL}/auth/refresh`,
      {},
      { withCredentials: true },
    );
    const token = response.data.data.accessToken;
    setAccessToken(token);
    return token;
  } catch {
    setAccessToken(null);
    return null;
  }
}
