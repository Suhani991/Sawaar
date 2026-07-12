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

export function MyJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    jobApi
      .listMyJobs()
      .then((result) => setJobs(result.items))
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load your jobs.')))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-gold-400">My Job Postings</h1>
          <p className="mt-1 text-sm text-ivory-400">
            Post a role, then let TalentMatch AI rank the best-fit designers for it.
          </p>
        </div>
        <Link to={ROUTES.JOBS_NEW}>
          <Button>Post a Job</Button>
        </Link>
      </div>

      {isLoading ? (
        <Spinner label="Loading your jobs…" />
      ) : error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : jobs.length === 0 ? (
        <p className="text-sm text-ivory-500">You haven't posted any jobs yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {jobs.map((job) => (
            <Card key={job.id} className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg text-ivory-50">{job.title}</h2>
                  <Badge tone={job.status === 'open' ? 'success' : 'neutral'} className="capitalize">
                    {job.status}
                  </Badge>
                </div>
                <p className="text-xs text-ivory-500">
                  {job.companyName ?? 'No company set'} · {job.category}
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
              <Link to={ROUTES.JOB_CANDIDATES(job.id)}>
                <Button variant="secondary">View Candidates</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
