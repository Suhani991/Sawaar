import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jobApi } from '@/api/job.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Spinner } from '@components/ui/Spinner';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { Job } from '@/types/job.types';

const STATUS_TONE: Record<string, 'gold' | 'neutral' | 'success' | 'danger'> = {
  open: 'success',
  closed: 'neutral',
  draft: 'gold',
  archived: 'danger',
};

export function MyJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    jobApi
      .listMyJobs()
      .then((result) => setJobs(result.items))
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load your jobs.')))
      .finally(() => setIsLoading(false));
  }, []);

  async function runAction(jobId: string, action: () => Promise<Job>): Promise<void> {
    setPendingAction(jobId);
    setError(null);
    try {
      const updated = await action();
      setJobs((current) => current.map((job) => (job.id === updated.id ? updated : job)));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update this job.'));
    } finally {
      setPendingAction(null);
    }
  }

  async function handleDuplicate(jobId: string): Promise<void> {
    setPendingAction(jobId);
    setError(null);
    try {
      const copy = await jobApi.duplicateJob(jobId);
      setJobs((current) => [copy, ...current]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not duplicate this job.'));
    } finally {
      setPendingAction(null);
    }
  }

  async function handleDelete(jobId: string): Promise<void> {
    if (!window.confirm('Delete this job posting? This cannot be undone.')) return;
    setPendingAction(jobId);
    setError(null);
    try {
      await jobApi.deleteJob(jobId);
      setJobs((current) => current.filter((job) => job.id !== jobId));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete this job.'));
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-gold-400">My Job Postings</h1>
          <p className="mt-1 text-sm text-ivory-400">
            Post a role, then let TalentMatch AI rank the best-fit designers for it.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={ROUTES.RECRUITER_DASHBOARD}>
            <Button variant="secondary">Dashboard</Button>
          </Link>
          <Link to={ROUTES.JOBS_NEW}>
            <Button>Post a Job</Button>
          </Link>
        </div>
      </div>

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {isLoading ? (
        <Spinner label="Loading your jobs…" />
      ) : jobs.length === 0 ? (
        <p className="text-sm text-ivory-500">You haven't posted any jobs yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {jobs.map((job) => {
            const isPending = pendingAction === job.id;
            return (
              <Card key={job.id} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg text-ivory-50">{job.title}</h2>
                      <Badge tone={STATUS_TONE[job.status] ?? 'neutral'} className="capitalize">
                        {job.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-ivory-500">
                      {job.companyName ?? 'No company set'} · {job.category} · {job.applicationsCount} applicant(s) ·{' '}
                      {job.viewsCount} view(s)
                    </p>
                    {job.requiredSkills.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {job.requiredSkills.map((skill) => (
                          <Badge key={skill} tone="gold">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Link to={ROUTES.JOB_CANDIDATES(job.id)}>
                      <Button variant="secondary" className="w-full">
                        Candidates
                      </Button>
                    </Link>
                    <Link to={ROUTES.JOB_APPLICANTS(job.id)}>
                      <Button variant="secondary" className="w-full">
                        Applicants
                      </Button>
                    </Link>
                    <Link to={ROUTES.JOB_ANALYTICS(job.id)}>
                      <Button variant="secondary" className="w-full">
                        Analytics
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-obsidian-600/60 pt-3">
                  {job.status === 'draft' && (
                    <Button
                      variant="ghost"
                      isLoading={isPending}
                      onClick={() => runAction(job.id, () => jobApi.publishJob(job.id))}
                    >
                      Publish
                    </Button>
                  )}
                  {job.status === 'open' && (
                    <Button
                      variant="ghost"
                      isLoading={isPending}
                      onClick={() => runAction(job.id, () => jobApi.unpublishJob(job.id))}
                    >
                      Unpublish
                    </Button>
                  )}
                  {job.status !== 'archived' && (
                    <Button
                      variant="ghost"
                      isLoading={isPending}
                      onClick={() => runAction(job.id, () => jobApi.archiveJob(job.id))}
                    >
                      Archive
                    </Button>
                  )}
                  <Button variant="ghost" isLoading={isPending} onClick={() => handleDuplicate(job.id)}>
                    Duplicate
                  </Button>
                  <Button variant="danger" isLoading={isPending} onClick={() => handleDelete(job.id)}>
                    Delete
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
