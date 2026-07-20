import { useEffect, useState } from 'react';
import { interactionApi } from '@/api/interaction.api';
import { jobApi } from '@/api/job.api';
import { Spinner } from '@components/ui/Spinner';
import { JobCard } from '@components/jobs/JobCard';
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
    <section className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-2xl font-semibold text-gold-400">Saved Jobs</h1>
      <p className="mt-1 text-sm text-ivory-400">Roles you've bookmarked to revisit later.</p>

      <div className="mt-6">
        {isLoading ? (
          <Spinner label="Loading saved jobs…" />
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : jobs.length === 0 ? (
          <p className="text-sm text-ivory-500">You haven't saved any jobs yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
