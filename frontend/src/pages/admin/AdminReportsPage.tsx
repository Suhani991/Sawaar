import { useEffect, useState } from 'react';
import { FlagTriangleRight } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Select } from '@components/ui/Select';
import { ConfirmActionModal } from '@components/admin/ConfirmActionModal';
import { EmptyState, Skeleton } from '@design-system/components';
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

const STATUS_TONE: Record<ReportStatus, 'danger' | 'success' | 'neutral'> = {
  open: 'danger',
  resolved: 'success',
  dismissed: 'neutral',
};

type PendingModal = { kind: 'resolve' | 'dismiss' | 'hide' | 'remove'; report: AdminReport };

export function AdminReportsPage() {
  const [status, setStatus] = useState<ReportStatus | ''>('open');
  const [targetType, setTargetType] = useState<ReportTargetType | ''>('');
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingModal, setPendingModal] = useState<PendingModal | null>(null);
  const [isSubmittingModal, setIsSubmittingModal] = useState(false);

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

  async function handleModalConfirm(note: string | undefined): Promise<void> {
    if (!pendingModal) return;
    const { kind, report } = pendingModal;
    setIsSubmittingModal(true);
    try {
      if (kind === 'resolve') {
        await adminApi.resolveReport(report.id, note);
      } else if (kind === 'dismiss') {
        await adminApi.dismissReport(report.id, note);
      } else if (isModeratable(report.targetType)) {
        await adminApi.moderateContent(TARGET_TYPE_TO_MODERATION[report.targetType], report.targetId, kind, {
          reportId: report.id,
          note,
        });
      }
      setPendingModal(null);
      load(true);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Action failed.'));
    } finally {
      setIsSubmittingModal(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-eyebrow">Operations</p>
        <h1 className="font-display text-3xl text-charcoal">Report Management</h1>
      </div>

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

      {error && <p className="text-sm text-terracotta">{error}</p>}

      {isLoading && reports.length === 0 ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {reports.length === 0 && (
            <EmptyState icon={FlagTriangleRight} title="No reports found" description="No reports match these filters." className="py-16" />
          )}
          {reports.map((report) => {
            return (
              <Card key={report.id} className="hover-lift">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="gold" className="capitalize">
                        {report.targetType}
                      </Badge>
                      <Badge tone={STATUS_TONE[report.status]}>{report.status}</Badge>
                      <span className="text-xs capitalize text-stone">{report.reason.replace(/_/g, ' ')}</span>
                    </div>
                    {report.details && <p className="mt-2 text-sm text-charcoal">{report.details}</p>}
                    <p className="mt-1 text-xs text-stone">Target id: {report.targetId}</p>
                  </div>
                  {report.status === 'open' && (
                    <div className="flex flex-wrap gap-2">
                      {isModeratable(report.targetType) && (
                        <>
                          <Button variant="secondary" onClick={() => setPendingModal({ kind: 'hide', report })}>
                            Hide Content
                          </Button>
                          <Button variant="danger" onClick={() => setPendingModal({ kind: 'remove', report })}>
                            Remove Content
                          </Button>
                        </>
                      )}
                      <Button variant="secondary" onClick={() => setPendingModal({ kind: 'resolve', report })}>
                        Resolve
                      </Button>
                      <Button variant="ghost" onClick={() => setPendingModal({ kind: 'dismiss', report })}>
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

      <ConfirmActionModal
        isOpen={pendingModal?.kind === 'resolve'}
        onClose={() => setPendingModal(null)}
        title="Resolve this report?"
        noteLabel="Resolution note (optional)"
        confirmLabel="Resolve"
        isSubmitting={isSubmittingModal}
        onConfirm={handleModalConfirm}
      />
      <ConfirmActionModal
        isOpen={pendingModal?.kind === 'dismiss'}
        onClose={() => setPendingModal(null)}
        title="Dismiss this report?"
        noteLabel="Dismissal note (optional)"
        confirmLabel="Dismiss"
        isSubmitting={isSubmittingModal}
        onConfirm={handleModalConfirm}
      />
      <ConfirmActionModal
        isOpen={pendingModal?.kind === 'hide'}
        onClose={() => setPendingModal(null)}
        title="Hide this content?"
        description="It stays on record but is no longer visible to other users."
        noteLabel="Note (optional)"
        confirmLabel="Hide"
        confirmVariant="danger"
        isSubmitting={isSubmittingModal}
        onConfirm={handleModalConfirm}
      />
      <ConfirmActionModal
        isOpen={pendingModal?.kind === 'remove'}
        onClose={() => setPendingModal(null)}
        title="Remove this content?"
        description="This takes the content down. This cannot be undone."
        noteLabel="Note (optional)"
        confirmLabel="Remove"
        confirmVariant="danger"
        isSubmitting={isSubmittingModal}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
}
