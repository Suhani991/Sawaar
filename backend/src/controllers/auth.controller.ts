import type { Request, Response } from 'express';
import { authService } from '@services/auth.service';
import { userService } from '@services/user.service';
import { ApiResponse } from '@utils/ApiResponse';
import { ApiError } from '@utils/ApiError';
import { env } from '@config/env';
import type {
  RegisterDto,
  LoginDto,
  ForgotPasswordDto,
  ResetPasswordBodyDto,
  ResetPasswordParamsDto,
  VerifyEmailParamsDto,
  ResendVerificationDto,
} from '@validators/auth.dto';

/**
 * Thin HTTP layer — parses the request, delegates to AuthService/UserService,
 * shapes the response. No business logic here (see docs/BACKEND_SPEC.md § 5).
 * Cookie handling lives here rather than in the service layer because it's an
 * HTTP transport concern, not a business rule.
 */

const REFRESH_COOKIE_PATH = `${env.API_PREFIX}/auth`;

function setRefreshCookie(res: Response, refreshToken: string): void {
  res.cookie(env.REFRESH_TOKEN_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: REFRESH_COOKIE_PATH,
    maxAge: env.REFRESH_TOKEN_COOKIE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(env.REFRESH_TOKEN_COOKIE_NAME, { path: REFRESH_COOKIE_PATH });
}

export async function register(req: Request, res: Response): Promise<void> {
  const dto = req.validated?.body as RegisterDto;
  const { user, tokens } = await authService.register(dto);

  setRefreshCookie(res, tokens.refreshToken);
  ApiResponse.created(res, { user, accessToken: tokens.accessToken }, 'Registration successful');
}

export async function login(req: Request, res: Response): Promise<void> {
  const dto = req.validated?.body as LoginDto;
  const { user, tokens } = await authService.login(dto);

  setRefreshCookie(res, tokens.refreshToken);
  ApiResponse.ok(res, { user, accessToken: tokens.accessToken }, 'Login successful');
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const token: unknown = req.cookies?.[env.REFRESH_TOKEN_COOKIE_NAME];
  if (typeof token !== 'string' || !token) {
    throw ApiError.unauthorized('No refresh token provided');
  }

  const tokens = await authService.refresh(token);
  setRefreshCookie(res, tokens.refreshToken);
  ApiResponse.ok(res, { accessToken: tokens.accessToken }, 'Token refreshed');
}

export async function logout(req: Request, res: Response): Promise<void> {
  if (req.user) {
    await authService.logout(req.user.id);
  }
  clearRefreshCookie(res);
  ApiResponse.noContent(res);
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const dto = req.validated?.body as ForgotPasswordDto;
  await authService.forgotPassword(dto.email);
  ApiResponse.ok(res, null, 'If an account exists for this email, a reset link has been sent');
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const { token } = req.validated?.params as ResetPasswordParamsDto;
  const { newPassword } = req.validated?.body as ResetPasswordBodyDto;
  await authService.resetPassword(token, newPassword);
  ApiResponse.ok(res, null, 'Password has been reset — please log in again');
}

export async function verifyEmail(req: Request, res: Response): Promise<void> {
  const { token } = req.validated?.params as VerifyEmailParamsDto;
  await authService.verifyEmail(token);
  ApiResponse.ok(res, null, 'Email verified successfully');
}

export async function resendVerification(req: Request, res: Response): Promise<void> {
  const dto = req.validated?.body as ResendVerificationDto;
  await authService.resendVerification(dto.email);
  ApiResponse.ok(res, null, 'If the account exists and is unverified, a new email has been sent');
}

export async function getCurrentUser(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  const result = await userService.getCurrentUser(req.user.id);
  ApiResponse.ok(res, result);
}
