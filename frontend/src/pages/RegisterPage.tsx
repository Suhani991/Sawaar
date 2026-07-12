import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Card } from '@components/ui/Card';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';

// Mirrors backend/src/validators/auth.dto.ts registerSchema — client-side
// validation is a UX convenience, the API remains the real enforcement point.
const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,30}$/, 'Lowercase letters, numbers, underscores only (3-30 chars)'),
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[a-z]/, 'Needs a lowercase letter')
      .regex(/[A-Z]/, 'Needs an uppercase letter')
      .regex(/[0-9]/, 'Needs a number'),
    confirmPassword: z.string(),
    role: z.enum(['designer', 'recruiter']),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'designer' },
  });

  async function onSubmit(values: RegisterFormValues): Promise<void> {
    setFormError(null);
    try {
      const { confirmPassword: _confirmPassword, ...payload } = values;
      await registerUser(payload);
      navigate(ROUTES.PROFILE_ME, { replace: true });
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to create your account right now.'));
    }
  }

  return (
    <section className="flex min-h-screen items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <h1 className="font-display text-2xl font-semibold text-gold-400">Join SAWAAR</h1>
        <p className="mt-1 text-sm text-ivory-400">Create your designer or recruiter account.</p>

        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="flex gap-3">
            {(['designer', 'recruiter'] as const).map((role) => (
              <label
                key={role}
                className="flex flex-1 cursor-pointer items-center justify-center rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm capitalize text-ivory-200 has-[:checked]:border-gold-500 has-[:checked]:text-gold-300"
              >
                <input type="radio" value={role} className="sr-only" {...register('role')} />
                {role}
              </label>
            ))}
          </div>

          <Input
            label="Full name"
            autoComplete="name"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Username"
            autoComplete="username"
            error={errors.username?.message}
            {...register('username')}
          />
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          {formError && <p className="text-sm text-red-400">{formError}</p>}

          <Button type="submit" isLoading={isSubmitting} className="mt-2 w-full">
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ivory-400">
          Already have an account?{' '}
          <Link to={ROUTES.LOGIN} className="text-gold-400 hover:text-gold-300">
            Sign in
          </Link>
        </p>
      </Card>
    </section>
  );
}
