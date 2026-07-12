import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { authRateLimiter } from '@middleware/rateLimiter';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordParamsSchema,
  resetPasswordBodySchema,
  verifyEmailParamsSchema,
  resendVerificationSchema,
} from '@validators/auth.dto';
import * as authController from '@controllers/auth.controller';

const router = Router();

router.post(
  '/register',
  validateRequest(registerSchema, 'body'),
  asyncHandler(authController.register),
);

router.post(
  '/login',
  authRateLimiter,
  validateRequest(loginSchema, 'body'),
  asyncHandler(authController.login),
);

router.post('/refresh', asyncHandler(authController.refresh));

router.post('/logout', authGuard, asyncHandler(authController.logout));

router.post(
  '/forgot-password',
  authRateLimiter,
  validateRequest(forgotPasswordSchema, 'body'),
  asyncHandler(authController.forgotPassword),
);

router.post(
  '/reset-password/:token',
  validateRequest(resetPasswordParamsSchema, 'params'),
  validateRequest(resetPasswordBodySchema, 'body'),
  asyncHandler(authController.resetPassword),
);

router.get(
  '/verify-email/:token',
  validateRequest(verifyEmailParamsSchema, 'params'),
  asyncHandler(authController.verifyEmail),
);

router.post(
  '/resend-verification',
  authRateLimiter,
  validateRequest(resendVerificationSchema, 'body'),
  asyncHandler(authController.resendVerification),
);

router.get('/me', authGuard, asyncHandler(authController.getCurrentUser));

export default router;
