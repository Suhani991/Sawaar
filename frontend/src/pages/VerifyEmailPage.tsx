import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import { Button, Card, EmptyState, Icon, Spinner } from '@design-system/components';
import { Input } from '@components/ui/Input';
import { authApi } from '@/api/auth.api';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';

type VerifyStatus = 'pending' | 'success' | 'error';

export function VerifyEmailPage() {
  const { token } = useParams<{ token: string }>();
  const [status, setStatus] = useState<VerifyStatus>('pending');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [resendEmail, setResendEmail] = useState('');
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [resendError, setResendError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setStatus('error');
      setErrorMessage('This verification link is missing a token.');
      return;
    }

    authApi
      .verifyEmail(token)
      .then(() => {
        if (!cancelled) setStatus('success');
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStatus('error');
          setErrorMessage(getApiErrorMessage(error, 'This verification link may have expired.'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleResend(event: FormEvent): Promise<void> {
    event.preventDefault();
    setResendError(null);
    setResendState('sending');
    try {
      await authApi.resendVerification(resendEmail);
      setResendState('sent');
    } catch (error) {
      setResendState('idle');
      setResendError(getApiErrorMessage(error, 'Unable to resend right now.'));
    }
  }

  if (status === 'pending') {
    return (
      <Card className="animate-slide-up flex w-full flex-col items-center gap-4 py-16">
        <Spinner label="Verifying your email…" />
      </Card>
    );
  }

  if (status === 'success') {
    return (
      <Card className="animate-slide-up w-full">
        <EmptyState
          icon={CheckCircle2}
          title="Email verified"
          description="Your email has been verified successfully."
        />
        <Link
          to={ROUTES.LOGIN}
          className="mt-2 block text-center text-sm font-medium text-clay transition-colors duration-150 hover:underline"
        >
          Continue to sign in
        </Link>
      </Card>
    );
  }

  return (
    <Card className="animate-slide-up w-full">
      <EmptyState icon={AlertCircle} title="Verification link expired" description={errorMessage ?? undefined} />

      {resendState === 'sent' ? (
        <p className="mt-4 text-center text-sm text-stone">
          If that account exists and is unverified, a new email is on its way.
        </p>
      ) : (
        <form onSubmit={handleResend} className="mt-4 flex flex-col gap-3">
          <Input
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            value={resendEmail}
            onChange={(event) => setResendEmail(event.target.value)}
            required
          />
          {resendError && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-center gap-2 rounded-lg border border-terracotta/30 bg-terracotta/5 px-3 py-2 text-sm text-terracotta"
            >
              <Icon icon={AlertCircle} size="sm" className="shrink-0" />
              {resendError}
            </div>
          )}
          <Button type="submit" isLoading={resendState === 'sending'} className="w-full">
            <Icon icon={Mail} size="sm" />
            Resend verification email
          </Button>
        </form>
      )}

      <Link
        to={ROUTES.LOGIN}
        className="mt-6 block text-center text-sm text-stone transition-colors duration-150 hover:text-clay"
      >
        Back to sign in
      </Link>
    </Card>
  );
}
