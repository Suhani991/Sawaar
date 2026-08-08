import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { ENV } from '@constants/env.constants';
import { getAccessToken, refreshAccessToken } from '@services/tokenStore';

/**
 * Single Axios instance used by every feature's API module (auth.api.ts,
 * profile.api.ts, portfolio.api.ts, ...) instead of each one constructing
 * its own client.
 */
/**
 * No default `Content-Type` here — axios sets `application/json` on its own
 * for a plain-object body, and (crucially) leaves it *unset* for a
 * `FormData` body so the browser can generate the multipart boundary
 * itself. A hardcoded `'Content-Type': 'application/json'` default used to
 * sit here and win for every request regardless of body type — every
 * `FormData` upload through this client (profile photo/cover, portfolio
 * media, resumes, collaboration images, message/task attachments) sent a
 * multipart body labeled as JSON, which the backend's multer middleware
 * can't parse, so `req.file` was always `undefined` and every one of those
 * uploads failed with "No file was uploaded" — confirmed on the wire
 * (`content-type: application/json` on an actual multipart POST) before
 * this fix.
 */
export const axiosClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  withCredentials: true,
});

axiosClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

/**
 * Refresh-on-401: a single retry per request, skipped for the auth endpoints
 * themselves so a failed login/refresh doesn't recurse into another refresh
 * attempt.
 */
axiosClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || !error.config) {
      return Promise.reject(error);
    }

    const config = error.config as RetryableConfig;
    const isAuthEndpoint =
      config.url?.includes('/auth/login') || config.url?.includes('/auth/refresh');

    if (error.response?.status === 401 && !config._retried && !isAuthEndpoint) {
      config._retried = true;
      const newToken = await refreshAccessToken();

      if (newToken) {
        config.headers = config.headers ?? new AxiosHeaders();
        config.headers.set('Authorization', `Bearer ${newToken}`);
        return axiosClient(config);
      }
    }

    return Promise.reject(error);
  },
);
