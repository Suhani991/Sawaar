import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { Button, Card, Icon } from '@design-system/components';
import { Input } from '@components/ui/Input';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const redirectTo = (location.state as { from?: Location })?.from?.pathname ?? ROUTES.PROFILE_ME;

  async function onSubmit(values: LoginFormValues): Promise<void> {
    setFormError(null);
    try {
      await login(values.email, values.password);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to log in right now.'));
    }
  }

  return (
    <Card className="animate-slide-up w-full">
      <p className="text-eyebrow text-clay">Welcome back</p>
      <h1 className="mt-2 font-display text-3xl text-charcoal">Sign in to SAWAAR</h1>
      <p className="mt-2 text-sm text-stone">Continue building your story.</p>

      <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          error={errors.email?.message}
          {...register('email')}
        />
        <div className="flex flex-col gap-1.5">
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            className="self-end text-xs text-stone transition-colors duration-150 hover:text-clay"
          >
            Forgot password?
          </Link>
        </div>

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
          Sign in
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-stone">
        Don&apos;t have an account?{' '}
        <Link to={ROUTES.REGISTER} className="font-medium text-clay transition-colors duration-150 hover:underline">
          Create one
        </Link>
      </p>
    </Card>
  );
}
