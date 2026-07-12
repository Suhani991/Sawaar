import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { ENV } from '@constants/env.constants';
import { getAccessToken, refreshAccessToken } from '@services/tokenStore';

/**
 * Single Axios instance used by every feature's API module (auth.api.ts,
 * profile.api.ts, portfolio.api.ts, ...) instead of each one constructing
 * its own client.
 */
export const axiosClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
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
