import { useEffect, useState } from 'react';
import { searchApi } from '@/api/search.api';
import { CollaborationCard } from '@components/collaborations/CollaborationCard';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { Checkbox, EmptyState, Skeleton } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import type { Collaboration } from '@/types/collaboration.types';

interface CollaborationResultsProps {
  initialQuery: string;
}

export function CollaborationResults({ initialQuery }: CollaborationResultsProps) {
  const [q, setQ] = useState(initialQuery);
  const [hasOpenPositions, setHasOpenPositions] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [items, setItems] = useState<Collaboration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    searchApi
      .searchCollaborations({ q: q || undefined, hasOpenPositions: hasOpenPositions || undefined, page })
      .then((result) => {
        setItems(result.items);
        setTotalPages(result.totalPages);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load collaborations.')))
      .finally(() => setIsLoading(false));
  }, [q, hasOpenPositions, page]);

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Input
          placeholder="Search collaborations…"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
          className="sm:col-span-2"
        />
        <Checkbox
          label="Open positions only"
          checked={hasOpenPositions}
          onChange={(e) => {
            setPage(1);
            setHasOpenPositions(e.target.checked);
          }}
        />
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-terracotta">{error}</p>
        ) : items.length === 0 ? (
          <EmptyState title="No collaborations found" description="Try a different search term or clear your filters." className="py-16" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {items.map((collaboration) => (
              <CollaborationCard key={collaboration.id} collaboration={collaboration} />
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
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
    </div>
  );
}
