import { useEffect, useState } from 'react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { Spinner } from '@components/ui/Spinner';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AdminJobFilters } from '@/types/admin.types';
import type { Job, JobStatus } from '@/types/job.types';

const STATUS_TONE: Record<JobStatus, 'success' | 'neutral' | 'danger'> = {
  open: 'success',
  closed: 'neutral',
  draft: 'neutral',
  archived: 'danger',
};

export function AdminJobsPage() {
  const [showExpiredOnly, setShowExpiredOnly] = useState(false);
  const [filters, setFilters] = useState<AdminJobFilters>({ page: 1, limit: 20 });
  const [jobs, setJobs] = useState<Job[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  function load(): void {
    setIsLoading(true);
    const request = showExpiredOnly ? adminApi.listExpiredJobs(filters) : adminApi.listJobs(filters);
    request
      .then((result) => {
        setJobs(result.items);
        setTotalPages(result.totalPages);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load jobs.')))
      .finally(() => setIsLoading(false));
  }

  useEffect(load, [filters, showExpiredOnly]);

  async function handleSetStatus(job: Job, status: JobStatus): Promise<void> {
    setPendingId(job.id);
    try {
      await adminApi.setJobStatus(job.id, status);
      load();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not update job status.'));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl text-ivory-50">Job Moderation</h1>

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Input
            label="Search"
            placeholder="Job title or company"
            value={filters.q ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value || undefined, page: 1 }))}
          />
          <Select
            label="Status"
            value={filters.status ?? ''}
            disabled={showExpiredOnly}
            onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as JobStatus, page: 1 }))}
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </Select>
          <Button
            variant={showExpiredOnly ? 'primary' : 'secondary'}
            onClick={() => {
              setShowExpiredOnly((v) => !v);
              setFilters((f) => ({ ...f, page: 1 }));
            }}
          >
            {showExpiredOnly ? 'Showing Expired Only' : 'Show Expired Only'}
          </Button>
        </div>
      </Card>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {isLoading ? (
        <Spinner label="Loading jobs…" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-ivory-600">
                <th className="py-2 font-normal">Job</th>
                <th className="py-2 font-normal">Category</th>
                <th className="py-2 font-normal">Status</th>
                <th className="py-2 font-normal">Applications</th>
                <th className="py-2 font-normal">Deadline</th>
                <th className="py-2 font-normal">Actions</th>
              </tr>
            </thead>
            <tbody className="text-ivory-200">
              {jobs.map((job) => {
                const isPending = pendingId === job.id;
                return (
                  <tr key={job.id} className="border-t border-obsidian-700">
                    <td className="py-2">
                      <p className="text-ivory-50">{job.title}</p>
                      <p className="text-xs text-ivory-600">{job.companyName ?? 'Independent'}</p>
                    </td>
                    <td className="py-2">{job.category}</td>
                    <td className="py-2">
                      <Badge tone={STATUS_TONE[job.status]} className="capitalize">
                        {job.status}
                      </Badge>
                    </td>
                    <td className="py-2 tabular-nums">{job.applicationsCount}</td>
                    <td className="py-2 text-xs">{job.deadline ? new Date(job.deadline).toLocaleDateString() : '—'}</td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-2">
                        {job.status !== 'closed' && (
                          <Button variant="secondary" isLoading={isPending} onClick={() => handleSetStatus(job, 'closed')}>
                            Close
                          </Button>
                        )}
                        {job.status !== 'archived' && (
                          <Button variant="ghost" isLoading={isPending} onClick={() => handleSetStatus(job, 'archived')}>
                            Archive
                          </Button>
                        )}
                        {job.status === 'closed' && (
                          <Button variant="secondary" isLoading={isPending} onClick={() => handleSetStatus(job, 'open')}>
                            Reopen
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-ivory-600">
                    No jobs match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="mt-4 flex items-center justify-between">
            <Button
              variant="secondary"
              disabled={(filters.page ?? 1) <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}
            >
              Previous
            </Button>
            <span className="text-xs text-ivory-600">
              Page {filters.page ?? 1} of {totalPages}
            </span>
            <Button
              variant="secondary"
              disabled={(filters.page ?? 1) >= totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}
            >
              Next
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
