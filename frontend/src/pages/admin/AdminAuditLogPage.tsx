import { useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Select } from '@components/ui/Select';
import { EmptyState, Skeleton, Table } from '@design-system/components';
import type { TableColumn } from '@design-system/components';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AuditLogEntry } from '@/types/admin.types';

const ENTITY_TYPES = ['user', 'post', 'comment', 'portfolioProject', 'collaboration', 'job', 'report', 'platformConfiguration'];

const COLUMNS: TableColumn<AuditLogEntry>[] = [
  {
    key: 'action',
    header: 'Action',
    render: (entry) => (
      <Badge tone="gold" className="capitalize">
        {entry.action.replace(/_/g, ' ')}
      </Badge>
    ),
  },
  {
    key: 'entity',
    header: 'Entity',
    render: (entry) => (
      <span className="text-xs">
        {entry.entityType}
        {entry.entityId ? ` · ${entry.entityId}` : ''}
      </span>
    ),
  },
  { key: 'admin', header: 'Admin', render: (entry) => <span className="text-xs">{entry.adminId}</span> },
  { key: 'ip', header: 'IP', render: (entry) => <span className="text-xs">{entry.ipAddress ?? '—'}</span> },
  {
    key: 'when',
    header: 'When',
    render: (entry) => <span className="text-xs">{new Date(entry.createdAt).toLocaleString()}</span>,
  },
];

export function AdminAuditLogPage() {
  const [entityType, setEntityType] = useState('');
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function load(reset: boolean): void {
    setIsLoading(true);
    adminApi
      .listAuditLogs({ entityType: entityType || undefined, cursor: reset ? undefined : (cursor ?? undefined) })
      .then((result) => {
        setEntries((prev) => (reset ? result.items : [...prev, ...result.items]));
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load audit logs.')))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the filter itself changes, not on every cursor advance
  }, [entityType]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-eyebrow">Operations</p>
        <h1 className="font-display text-3xl text-charcoal">Audit Log</h1>
      </div>

      <Card>
        <Select name="entityType" label="Entity Type" value={entityType} onChange={(e) => setEntityType(e.target.value)}>
          <option value="">All entity types</option>
          {ENTITY_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
      </Card>

      {error && <p className="text-sm text-terracotta">{error}</p>}

      {isLoading && entries.length === 0 ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState icon={ScrollText} title="No audit log entries yet" className="py-16" />
      ) : (
        <>
          <Table columns={COLUMNS} rows={entries} rowKey={(entry) => entry.id} />
          {hasMore && (
            <div className="flex justify-center">
              <Button variant="secondary" isLoading={isLoading} onClick={() => load(false)}>
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
