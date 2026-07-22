import { useEffect, useState } from 'react';
import { searchApi } from '@/api/search.api';
import { CollaborationCard } from '@components/collaborations/CollaborationCard';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { Spinner } from '@components/ui/Spinner';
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
        <label className="flex items-center gap-2 text-sm text-ivory-300">
          <input
            type="checkbox"
            checked={hasOpenPositions}
            onChange={(e) => {
              setPage(1);
              setHasOpenPositions(e.target.checked);
            }}
          />
          Open positions only
        </label>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <Spinner label="Loading collaborations…" />
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-ivory-500">No collaborations match your filters.</p>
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
