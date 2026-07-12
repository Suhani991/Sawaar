import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

const emailSchema = z.string().trim().toLowerCase().email('Invalid email address');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9_]{3,30}$/,
      'Username must be 3-30 characters: lowercase letters, numbers, underscores only',
    ),
  email: emailSchema,
  password: passwordSchema,
  // Public registration only ever creates designer/recruiter accounts —
  // admin accounts are provisioned directly, never through this endpoint.
  role: z.enum(['designer', 'recruiter'], {
    errorMap: () => ({ message: 'Role must be either "designer" or "recruiter"' }),
  }),
});
export type RegisterDto = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});
export type LoginDto = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordParamsSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
});
export type ResetPasswordParamsDto = z.infer<typeof resetPasswordParamsSchema>;

export const resetPasswordBodySchema = z.object({
  newPassword: passwordSchema,
});
export type ResetPasswordBodyDto = z.infer<typeof resetPasswordBodySchema>;

export const verifyEmailParamsSchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
});
export type VerifyEmailParamsDto = z.infer<typeof verifyEmailParamsSchema>;

export const resendVerificationSchema = z.object({
  email: emailSchema,
});
export type ResendVerificationDto = z.infer<typeof resendVerificationSchema>;
