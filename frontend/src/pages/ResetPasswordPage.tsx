import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button, Card, EmptyState, Icon } from '@design-system/components';
import { Input } from '@components/ui/Input';
import { authApi } from '@/api/auth.api';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';

// Mirrors backend/src/validators/auth.dto.ts's password rules (same as
// registerSchema) — client-side validation is a UX convenience only.
const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[a-z]/, 'Needs a lowercase letter')
      .regex(/[A-Z]/, 'Needs an uppercase letter')
      .regex(/[0-9]/, 'Needs a number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordPage() {
  const { token } = useParams<{ token: string }>();
  const [formError, setFormError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({ resolver: zodResolver(resetPasswordSchema) });

  async function onSubmit(values: ResetPasswordFormValues): Promise<void> {
    setFormError(null);
    try {
      await authApi.resetPassword(token ?? '', values.newPassword);
      setIsComplete(true);
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'This reset link may have expired. Please request a new one.'));
    }
  }

  if (isComplete) {
    return (
      <Card className="animate-slide-up w-full">
        <EmptyState
          icon={CheckCircle2}
          title="Password reset"
          description="Your password has been changed. Please sign in again with your new password."
        />
        <Link
          to={ROUTES.LOGIN}
          className="mt-2 block text-center text-sm font-medium text-clay transition-colors duration-150 hover:underline"
        >
          Back to sign in
        </Link>
      </Card>
    );
  }

  return (
    <Card className="animate-slide-up w-full">
      <p className="text-eyebrow text-clay">Reset your password</p>
      <h1 className="mt-2 font-display text-3xl text-charcoal">Choose a new password</h1>
      <p className="mt-2 text-sm text-stone">Make it something you haven&apos;t used before.</p>

      <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          autoFocus
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        {formError && (
          <div
            role="alert"
            aria-live="polite"
            className="flex items-center gap-2 rounded-lg border border-terracotta/30 bg-terracotta/5 px-3 py-2 text-sm text-terracotta"
          >
            <Icon icon={AlertCircle} size="sm" className="shrink-0" />
            {formError}
          </div>
        )}

        <Button type="submit" isLoading={isSubmitting} className="mt-2 w-full">
          Reset password
        </Button>
      </form>
    </Card>
  );
}
