import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jobApplicationApi } from '@/api/job-application.api';
import { jobApi } from '@/api/job.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Spinner } from '@components/ui/Spinner';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import { APPLICATION_STATUS_LABELS, type Application } from '@/types/job-application.types';

const STATUS_TONE: Record<string, 'gold' | 'neutral' | 'success' | 'danger'> = {
  applied: 'neutral',
  under_review: 'gold',
  shortlisted: 'gold',
  interview_scheduled: 'gold',
  offer_extended: 'success',
  accepted: 'success',
  rejected: 'danger',
};

export function MyApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobTitles, setJobTitles] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);

  useEffect(() => {
    jobApplicationApi
      .listMyApplications()
      .then(async (result) => {
        setApplications(result.items);
        const uniqueJobIds = Array.from(new Set(result.items.map((app) => app.jobId)));
        const jobs = await Promise.all(
          uniqueJobIds.map((jobId) => jobApi.getJob(jobId).catch(() => null)),
        );
        setJobTitles(
          Object.fromEntries(
            jobs.filter((job): job is NonNullable<typeof job> => job !== null).map((job) => [job.id, job.title]),
          ),
        );
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load your applications.')))
      .finally(() => setIsLoading(false));
  }, []);

  async function handleWithdraw(applicationId: string): Promise<void> {
    if (!window.confirm('Withdraw this application?')) return;
    setWithdrawingId(applicationId);
    try {
      await jobApplicationApi.withdraw(applicationId);
      setApplications((current) => current.filter((app) => app.id !== applicationId));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not withdraw the application.'));
    } finally {
      setWithdrawingId(null);
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-2xl font-semibold text-gold-400">My Applications</h1>
      <p className="mt-1 text-sm text-ivory-400">Track the status of every role you've applied to.</p>

      <div className="mt-6">
        {isLoading ? (
          <Spinner label="Loading your applications…" />
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : applications.length === 0 ? (
          <p className="text-sm text-ivory-500">
            You haven't applied to any jobs yet.{' '}
            <Link to={ROUTES.JOB_BOARD} className="text-gold-400 hover:underline">
              Browse the job board
            </Link>
            .
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {applications.map((application) => (
              <Card key={application.id} className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base text-ivory-50">
                    {jobTitles[application.jobId] ?? 'Loading job…'}
                  </h2>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge tone={STATUS_TONE[application.status] ?? 'neutral'}>
                      {APPLICATION_STATUS_LABELS[application.status]}
                    </Badge>
                    {application.matchScore && (
                      <span className="text-xs text-ivory-500">Match: {application.matchScore.score}/100</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-ivory-500">
                    Applied {new Date(application.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  variant="danger"
                  onClick={() => handleWithdraw(application.id)}
                  isLoading={withdrawingId === application.id}
                >
                  Withdraw
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
