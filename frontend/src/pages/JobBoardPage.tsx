import { useEffect, useState } from 'react';
import { jobApi } from '@/api/job.api';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { Button } from '@components/ui/Button';
import { Spinner } from '@components/ui/Spinner';
import { JobCard } from '@components/jobs/JobCard';
import { getApiErrorMessage } from '@utils/apiError';
import type { Job, JobEmploymentType } from '@/types/job.types';

const EMPLOYMENT_TYPES: JobEmploymentType[] = ['full-time', 'part-time', 'freelance', 'internship'];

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

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-2xl font-semibold text-gold-400">Job Board</h1>
      <p className="mt-1 text-sm text-ivory-400">Find your next role in fashion.</p>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Input
          placeholder="Search jobs…"
          value={q}
          onChange={(event) => {
            setPage(1);
            setQ(event.target.value);
          }}
          className="sm:col-span-2"
        />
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
        <label className="flex items-center gap-2 text-sm text-ivory-300">
          <input
            type="checkbox"
            checked={remote}
            onChange={(event) => {
              setPage(1);
              setRemote(event.target.checked);
            }}
          />
          Remote only
        </label>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <Spinner label="Loading jobs…" />
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : jobs.length === 0 ? (
          <p className="text-sm text-ivory-500">No jobs match your filters.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-ivory-500">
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
