import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { searchApi } from '@/api/search.api';
import { PortfolioCard } from '@components/portfolio/PortfolioCard';
import { Input } from '@components/ui/Input';
import { EmptyState, Icon, Skeleton } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import type { PortfolioProject } from '@/types/portfolio.types';

interface PortfolioResultsProps {
  initialQuery: string;
}

const QUICK_FILTERS = ['minimalist', 'streetwear', 'bridal', 'linen', 'denim', 'luxury'];

export function PortfolioResults({ initialQuery }: PortfolioResultsProps) {
  const [q, setQ] = useState(initialQuery);
  const [garmentType, setGarmentType] = useState('');
  const [style, setStyle] = useState('');
  const [items, setItems] = useState<PortfolioProject[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    searchApi
      .searchPortfolios({ q: q || undefined, garmentType: garmentType || undefined, style: style || undefined })
      .then((result) => {
        setItems(result.items);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load portfolios.')))
      .finally(() => setIsLoading(false));
  }, [q, garmentType, style]);

  function loadMore(): void {
    if (!cursor) return;
    searchApi
      .searchPortfolios({ q: q || undefined, garmentType: garmentType || undefined, style: style || undefined, cursor })
      .then((result) => {
        setItems((prev) => [...prev, ...result.items]);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch(() => undefined);
  }

  return (
    <div>
      <Input placeholder='Try "minimalist beige bridal gowns"…' value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {QUICK_FILTERS.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => setStyle((prev) => (prev === term ? '' : term))}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150 ${
              style === term ? 'bg-charcoal text-ivory' : 'bg-linen text-stone hover:bg-sand'
            }`}
          >
            {term}
          </button>
        ))}
        {garmentType && (
          <button
            type="button"
            onClick={() => setGarmentType('')}
            className="flex items-center gap-1 rounded-full bg-sand px-3 py-1 text-xs text-stone transition-colors duration-150 hover:text-terracotta"
          >
            {garmentType} <Icon icon={X} size="xs" />
          </button>
        )}
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="aspect-[4/5] w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-terracotta">{error}</p>
        ) : items.length === 0 ? (
          <EmptyState title="No portfolio projects found" description="Try a different search term or clear your filters." className="py-16" />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {items.map((project) => (
              <PortfolioCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>

      {hasMore && (
        <button type="button" onClick={loadMore} className="mx-auto mt-6 block text-xs text-stone transition-colors duration-150 hover:text-clay">
          Load more portfolios
        </button>
      )}
    </div>
  );
}
