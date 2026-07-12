import axios from 'axios';
import { ENV } from '@constants/env.constants';

/**
 * Single Axios instance used by every feature's API module (auth.api.ts,
 * portfolio.api.ts, ...) instead of each one constructing its own client.
 *
 * Auth-token attachment and refresh-on-401 interceptors are added in Epic 1
 * once AuthContext exists — see docs/ARCHITECTURE.md § 11.2.
 */
export const axiosClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});
