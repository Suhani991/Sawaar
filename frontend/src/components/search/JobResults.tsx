import { useEffect, useState } from 'react';
import { searchApi } from '@/api/search.api';
import { JobCard } from '@components/jobs/JobCard';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { Button } from '@components/ui/Button';
import { Spinner } from '@components/ui/Spinner';
import { getApiErrorMessage } from '@utils/apiError';
import type { Job, JobEmploymentType } from '@/types/job.types';

const EMPLOYMENT_TYPES: JobEmploymentType[] = ['full-time', 'part-time', 'freelance', 'internship'];

interface JobResultsProps {
  initialQuery: string;
}

export function JobResults({ initialQuery }: JobResultsProps) {
  const [q, setQ] = useState(initialQuery);
  const [type, setType] = useState<JobEmploymentType | ''>('');
  const [experienceLevel, setExperienceLevel] = useState<'' | 'entry' | 'mid' | 'senior'>('');
  const [remote, setRemote] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    searchApi
      .searchJobs({
        q: q || undefined,
        type: type || undefined,
        experienceLevel: experienceLevel || undefined,
        remote: remote || undefined,
        page,
      })
      .then((result) => {
        setJobs(result.items);
        setTotalPages(result.totalPages);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load jobs.')))
      .finally(() => setIsLoading(false));
  }, [q, type, experienceLevel, remote, page]);

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Input
          placeholder="Search jobs…"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
          className="sm:col-span-2"
        />
        <Select
          value={type}
          onChange={(e) => {
            setPage(1);
            setType(e.target.value as JobEmploymentType | '');
          }}
        >
          <option value="">All employment types</option>
          {EMPLOYMENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace('-', ' ')}
            </option>
          ))}
        </Select>
        <Select
          value={experienceLevel}
          onChange={(e) => {
            setPage(1);
            setExperienceLevel(e.target.value as typeof experienceLevel);
          }}
        >
          <option value="">Any experience level</option>
          <option value="entry">Entry</option>
          <option value="mid">Mid</option>
          <option value="senior">Senior</option>
        </Select>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-ivory-300">
        <input
          type="checkbox"
          checked={remote}
          onChange={(e) => {
            setPage(1);
            setRemote(e.target.checked);
          }}
        />
        Remote only
      </label>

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
    </div>
  );
}
