import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { jobApi } from '@/api/job.api';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { Button } from '@components/ui/Button';
import { JobCard } from '@components/jobs/JobCard';
import { EmptyState, Icon, Skeleton } from '@design-system/components';
import { GridLayout } from '@design-system/layouts';
import { getApiErrorMessage } from '@utils/apiError';
import type { Job, JobEmploymentType } from '@/types/job.types';

const EMPLOYMENT_TYPES: JobEmploymentType[] = ['full-time', 'part-time', 'freelance', 'internship'];

/** The single most-applied-to job on the current page — a real signal, never a fabricated flag. */
function findFeaturedId(jobs: Job[]): string | null {
  const mostApplied = jobs.reduce((best, job) => (job.applicationsCount > best.applicationsCount ? job : best), jobs[0]);
  return mostApplied && mostApplied.applicationsCount > 0 ? mostApplied.id : null;
}

export function JobBoardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState('');
  const [type, setType] = useState<JobEmploymentType | ''>('');
  const [remote, setRemote] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    jobApi
      .listPublicJobs({ q: q || undefined, type: type || undefined, remote: remote || undefined, page })
      .then((result) => {
        setJobs(result.items);
        setTotalPages(result.totalPages);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load jobs.')))
      .finally(() => setIsLoading(false));
  }, [page, q, type, remote]);

  const featuredId = useMemo(() => findFeaturedId(jobs), [jobs]);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <p className="text-eyebrow">Fashion Careers</p>
      <h1 className="font-display text-3xl text-charcoal">Job Board</h1>
      <p className="mt-1 text-sm text-stone">Find your next role in fashion.</p>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Icon icon={Search} size="sm" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone" />
          <Input
            placeholder="Search jobs…"
            value={q}
            onChange={(event) => {
              setPage(1);
              setQ(event.target.value);
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={type}
          onChange={(event) => {
            setPage(1);
            setType(event.target.value as JobEmploymentType | '');
          }}
        >
          <option value="">All employment types</option>
          {EMPLOYMENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace('-', ' ')}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-stone">
          <input
            type="checkbox"
            checked={remote}
            className="h-4 w-4 accent-clay"
            onChange={(event) => {
              setPage(1);
              setRemote(event.target.checked);
            }}
          />
          Remote only
        </label>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <GridLayout columns={2}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-48 w-full rounded-2xl" />
            ))}
          </GridLayout>
        ) : error ? (
          <p className="text-sm text-terracotta">{error}</p>
        ) : jobs.length === 0 ? (
          <EmptyState title="No jobs match your filters" description="Try a broader search or check back soon for new roles." />
        ) : (
          <GridLayout columns={2}>
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} featured={job.id === featuredId} />
            ))}
          </GridLayout>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-stone">
            Page {page} of {totalPages}
          </span>
          <Button variant="ghost" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </section>
  );
}
