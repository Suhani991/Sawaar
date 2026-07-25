import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { AlertCircle, Mail } from 'lucide-react';
import { Button, Card, EmptyState, Icon } from '@design-system/components';
import { Input } from '@components/ui/Input';
import { authApi } from '@/api/auth.api';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';

const forgotPasswordSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({ resolver: zodResolver(forgotPasswordSchema) });

  async function onSubmit(values: ForgotPasswordFormValues): Promise<void> {
    setFormError(null);
    try {
      await authApi.forgotPassword(values.email);
      setSubmittedEmail(values.email);
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to send the reset email right now.'));
    }
  }

  if (submittedEmail) {
    return (
      <Card className="animate-slide-up w-full">
        <EmptyState
          icon={Mail}
          title="Check your email"
          description={`If an account exists for ${submittedEmail}, we've sent a link to reset your password.`}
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
      <h1 className="mt-2 font-display text-3xl text-charcoal">Forgot password?</h1>
      <p className="mt-2 text-sm text-stone">
        Enter the email on your account and we&apos;ll send you a link to reset it.
      </p>

      <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          error={errors.email?.message}
          {...register('email')}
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
          Send reset link
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-stone">
        Remembered it after all?{' '}
        <Link to={ROUTES.LOGIN} className="font-medium text-clay transition-colors duration-150 hover:underline">
          Back to sign in
        </Link>
      </p>
    </Card>
  );
}
