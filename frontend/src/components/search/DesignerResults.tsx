import { useEffect, useState } from 'react';
import { searchApi } from '@/api/search.api';
import { ProfileCard } from '@components/profile/ProfileCard';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { EmptyState, Skeleton } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import type { PublicProfile } from '@/types/profile.types';

interface DesignerResultsProps {
  initialQuery: string;
}

export function DesignerResults({ initialQuery }: DesignerResultsProps) {
  const [q, setQ] = useState(initialQuery);
  const [city, setCity] = useState('');
  const [availability, setAvailability] = useState<'' | 'available' | 'busy' | 'not_available'>('');
  const [items, setItems] = useState<PublicProfile[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    searchApi
      .searchDesigners({ q: q || undefined, city: city || undefined, availability: availability || undefined })
      .then((result) => {
        setItems(result.items);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load designers.')))
      .finally(() => setIsLoading(false));
  }, [q, city, availability]);

  function loadMore(): void {
    if (!cursor) return;
    searchApi
      .searchDesigners({ q: q || undefined, city: city || undefined, availability: availability || undefined, cursor })
      .then((result) => {
        setItems((prev) => [...prev, ...result.items]);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch(() => undefined);
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Input placeholder="Search designers…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:col-span-2" />
        <Input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
        <Select value={availability} onChange={(e) => setAvailability(e.target.value as typeof availability)}>
          <option value="">Any availability</option>
          <option value="available">Available</option>
          <option value="busy">Busy</option>
          <option value="not_available">Not available</option>
        </Select>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-44 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-terracotta">{error}</p>
        ) : items.length === 0 ? (
          <EmptyState title="No designers found" description="Try a different search term or clear your filters." className="py-16" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {items.map((profile) => (
              <ProfileCard key={profile.userId} profile={profile} />
            ))}
          </div>
        )}
      </div>

      {hasMore && (
        <button type="button" onClick={loadMore} className="mx-auto mt-6 block text-xs text-stone transition-colors duration-150 hover:text-clay">
          Load more designers
        </button>
      )}
    </div>
  );
}
