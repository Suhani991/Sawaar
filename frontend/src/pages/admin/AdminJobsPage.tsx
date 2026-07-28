import { useEffect, useState } from 'react';
import { Briefcase } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { EmptyState, Pagination, Skeleton, Table } from '@design-system/components';
import type { TableColumn } from '@design-system/components';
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

  const columns: TableColumn<Job>[] = [
    {
      key: 'job',
      header: 'Job',
      render: (job) => (
        <span>
          <span className="block text-charcoal">{job.title}</span>
          <span className="block text-xs text-stone">{job.companyName ?? 'Independent'}</span>
        </span>
      ),
    },
    { key: 'category', header: 'Category', render: (job) => job.category },
    {
      key: 'status',
      header: 'Status',
      render: (job) => (
        <Badge tone={STATUS_TONE[job.status]} className="capitalize">
          {job.status}
        </Badge>
      ),
    },
    { key: 'applications', header: 'Applications', render: (job) => job.applicationsCount, className: 'tabular-nums' },
    {
      key: 'deadline',
      header: 'Deadline',
      render: (job) => (job.deadline ? new Date(job.deadline).toLocaleDateString() : '—'),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (job) => {
        const isPending = pendingId === job.id;
        return (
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
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-eyebrow">Operations</p>
        <h1 className="font-display text-3xl text-charcoal">Job Moderation</h1>
      </div>

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Input
            name="q"
            label="Search"
            placeholder="Job title or company"
            value={filters.q ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value || undefined, page: 1 }))}
          />
          <Select
            name="status"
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
          <button
            type="button"
            onClick={() => {
              setShowExpiredOnly((v) => !v);
              setFilters((f) => ({ ...f, page: 1 }));
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
              showExpiredOnly ? 'bg-charcoal text-ivory' : 'bg-linen text-stone hover:bg-sand'
            }`}
          >
            {showExpiredOnly ? 'Showing Expired Only' : 'Show Expired Only'}
          </button>
        </div>
      </Card>

      {error && <p className="text-sm text-terracotta">{error}</p>}

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState icon={Briefcase} title="No jobs found" description="No jobs match these filters." className="py-16" />
      ) : (
        <>
          <Table columns={columns} rows={jobs} rowKey={(job) => job.id} />
          <Pagination
            page={filters.page ?? 1}
            totalPages={totalPages}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          />
        </>
      )}
    </div>
  );
}
