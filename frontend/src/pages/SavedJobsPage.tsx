import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { interactionApi } from '@/api/interaction.api';
import { jobApi } from '@/api/job.api';
import { JobCard } from '@components/jobs/JobCard';
import { Button, EmptyState, Skeleton } from '@design-system/components';
import { GridLayout } from '@design-system/layouts';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { Job } from '@/types/job.types';

export function SavedJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    interactionApi
      .listMyBookmarks('job')
      .then(async (result) => {
        const loaded = await Promise.all(
          result.items.map((bookmark) => jobApi.getJob(bookmark.targetId).catch(() => null)),
        );
        setJobs(loaded.filter((job): job is Job => job !== null));
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load your saved jobs.')))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <p className="text-eyebrow">For Later</p>
      <h1 className="font-display text-3xl text-charcoal">Saved Jobs</h1>
      <p className="mt-1 text-sm text-stone">Roles you&rsquo;ve bookmarked to revisit later.</p>

      <div className="mt-8">
        {isLoading ? (
          <GridLayout columns={2}>
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-48 w-full rounded-2xl" />
            ))}
          </GridLayout>
        ) : error ? (
          <p className="text-sm text-terracotta">{error}</p>
        ) : jobs.length === 0 ? (
          <EmptyState
            title="No saved jobs yet"
            description="Bookmark a role from the job board to revisit it here."
            action={
              <Link to={ROUTES.JOB_BOARD}>
                <Button variant="secondary">Browse the Job Board</Button>
              </Link>
            }
          />
        ) : (
          <GridLayout columns={2}>
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </GridLayout>
        )}
      </div>
    </section>
  );
}
