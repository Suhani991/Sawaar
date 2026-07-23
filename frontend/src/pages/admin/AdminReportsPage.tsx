import { useEffect, useState } from 'react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Select } from '@components/ui/Select';
import { Spinner } from '@components/ui/Spinner';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AdminReport, ReportStatus, ReportTargetType } from '@/types/admin.types';

const TARGET_TYPE_TO_MODERATION = {
  post: 'post',
  portfolioProject: 'portfolioProject',
  comment: 'comment',
} as const;

function isModeratable(targetType: ReportTargetType): targetType is keyof typeof TARGET_TYPE_TO_MODERATION {
  return targetType in TARGET_TYPE_TO_MODERATION;
}

export function AdminReportsPage() {
  const [status, setStatus] = useState<ReportStatus | ''>('open');
  const [targetType, setTargetType] = useState<ReportTargetType | ''>('');
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  function load(reset: boolean): void {
    setIsLoading(true);
    adminApi
      .listReports({
        status: status || undefined,
        targetType: targetType || undefined,
        cursor: reset ? undefined : (cursor ?? undefined),
      })
      .then((result) => {
        setReports((prev) => (reset ? result.items : [...prev, ...result.items]));
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load reports.')))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the filters themselves change, not on every cursor advance
  }, [status, targetType]);

  async function withPending(id: string, action: () => Promise<void>): Promise<void> {
    setPendingId(id);
    try {
      await action();
      load(true);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Action failed.'));
    } finally {
      setPendingId(null);
    }
  }

  async function handleResolve(report: AdminReport): Promise<void> {
    const note = window.prompt('Resolution note (optional):') ?? undefined;
    await withPending(report.id, async () => {
      await adminApi.resolveReport(report.id, note);
    });
  }

  async function handleDismiss(report: AdminReport): Promise<void> {
    const note = window.prompt('Dismissal note (optional):') ?? undefined;
    await withPending(report.id, async () => {
      await adminApi.dismissReport(report.id, note);
    });
  }

  async function handleTakeAction(report: AdminReport, action: 'hide' | 'remove'): Promise<void> {
    if (!isModeratable(report.targetType)) return;
    const note = window.prompt(`Note for this ${action} action (optional):`) ?? undefined;
    await withPending(report.id, async () => {
      await adminApi.moderateContent(TARGET_TYPE_TO_MODERATION[report.targetType as keyof typeof TARGET_TYPE_TO_MODERATION], report.targetId, action, {
        reportId: report.id,
        note,
      });
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl text-ivory-50">Report Management</h1>

      <Card>
        <div className="flex flex-wrap gap-3">
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as ReportStatus | '')}>
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </Select>
          <Select
            label="Target Type"
            value={targetType}
            onChange={(e) => setTargetType(e.target.value as ReportTargetType | '')}
          >
            <option value="">All types</option>
            <option value="post">Post</option>
            <option value="comment">Comment</option>
            <option value="portfolioProject">Portfolio Project</option>
            <option value="job">Job</option>
            <option value="user">User</option>
          </Select>
        </div>
      </Card>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {isLoading && reports.length === 0 ? (
        <Spinner label="Loading reports…" />
      ) : (
        <div className="flex flex-col gap-3">
          {reports.length === 0 && <p className="text-sm text-ivory-500">No reports match these filters.</p>}
          {reports.map((report) => {
            const isPending = pendingId === report.id;
            return (
              <Card key={report.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="gold" className="capitalize">
                        {report.targetType}
                      </Badge>
                      <Badge tone={report.status === 'open' ? 'danger' : report.status === 'resolved' ? 'success' : 'neutral'}>
                        {report.status}
                      </Badge>
                      <span className="text-xs capitalize text-ivory-500">{report.reason.replace(/_/g, ' ')}</span>
                    </div>
                    {report.details && <p className="mt-2 text-sm text-ivory-200">{report.details}</p>}
                    <p className="mt-1 text-xs text-ivory-600">Target id: {report.targetId}</p>
                  </div>
                  {report.status === 'open' && (
                    <div className="flex flex-wrap gap-2">
                      {isModeratable(report.targetType) && (
                        <>
                          <Button variant="secondary" isLoading={isPending} onClick={() => handleTakeAction(report, 'hide')}>
                            Hide Content
                          </Button>
                          <Button variant="danger" isLoading={isPending} onClick={() => handleTakeAction(report, 'remove')}>
                            Remove Content
                          </Button>
                        </>
                      )}
                      <Button variant="secondary" isLoading={isPending} onClick={() => handleResolve(report)}>
                        Resolve
                      </Button>
                      <Button variant="ghost" isLoading={isPending} onClick={() => handleDismiss(report)}>
                        Dismiss
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
          {hasMore && (
            <Button variant="secondary" isLoading={isLoading} onClick={() => load(false)}>
              Load more
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
