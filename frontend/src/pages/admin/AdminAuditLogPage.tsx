import { useEffect, useState } from 'react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Select } from '@components/ui/Select';
import { Spinner } from '@components/ui/Spinner';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AuditLogEntry } from '@/types/admin.types';

const ENTITY_TYPES = ['user', 'post', 'comment', 'portfolioProject', 'collaboration', 'job', 'report', 'platformConfiguration'];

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
      <h1 className="font-display text-2xl text-ivory-50">Audit Log</h1>

      <Card>
        <Select label="Entity Type" value={entityType} onChange={(e) => setEntityType(e.target.value)}>
          <option value="">All entity types</option>
          {ENTITY_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
      </Card>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {isLoading && entries.length === 0 ? (
        <Spinner label="Loading audit log…" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-ivory-600">
                <th className="py-2 font-normal">Action</th>
                <th className="py-2 font-normal">Entity</th>
                <th className="py-2 font-normal">Admin</th>
                <th className="py-2 font-normal">IP</th>
                <th className="py-2 font-normal">When</th>
              </tr>
            </thead>
            <tbody className="text-ivory-200">
              {entries.map((entry) => (
                <tr key={entry.id} className="border-t border-obsidian-700">
                  <td className="py-2">
                    <Badge tone="gold" className="capitalize">
                      {entry.action.replace(/_/g, ' ')}
                    </Badge>
                  </td>
                  <td className="py-2 text-xs">
                    {entry.entityType}
                    {entry.entityId ? ` · ${entry.entityId}` : ''}
                  </td>
                  <td className="py-2 text-xs">{entry.adminId}</td>
                  <td className="py-2 text-xs">{entry.ipAddress ?? '—'}</td>
                  <td className="py-2 text-xs">{new Date(entry.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {entries.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-ivory-600">
                    No audit log entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {hasMore && (
            <div className="mt-4 flex justify-center">
              <Button variant="secondary" isLoading={isLoading} onClick={() => load(false)}>
                Load more
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
