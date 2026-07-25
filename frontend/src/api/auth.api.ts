import { axiosClient } from '@services/axiosClient';
import type { ApiSuccessResponse } from '@sawaar/shared';
import type { AuthResponse, AuthUser } from '@/types/auth.types';

export interface RegisterPayload {
  name: string;
  username: string;
  email: string;
  password: string;
  role: 'designer' | 'recruiter';
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface CurrentUserResponse {
  user: AuthUser;
  profile: unknown;
  permissions: string[];
}

export const authApi = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AuthResponse>>(
      '/auth/register',
      payload,
    );
    return data.data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await axiosClient.post<ApiSuccessResponse<AuthResponse>>(
      '/auth/login',
      payload,
    );
    return data.data;
  },

  async logout(): Promise<void> {
    await axiosClient.post('/auth/logout');
  },

  async getMe(): Promise<CurrentUserResponse> {
    const { data } = await axiosClient.get<ApiSuccessResponse<CurrentUserResponse>>('/auth/me');
    return data.data;
  },

  async forgotPassword(email: string): Promise<void> {
    await axiosClient.post('/auth/forgot-password', { email });
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await axiosClient.post(`/auth/reset-password/${token}`, { newPassword });
  },

  async verifyEmail(token: string): Promise<void> {
    await axiosClient.get(`/auth/verify-email/${token}`);
  },

  async resendVerification(email: string): Promise<void> {
    await axiosClient.post('/auth/resend-verification', { email });
  },
};
