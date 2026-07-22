import { useEffect, useState } from 'react';
import { searchApi } from '@/api/search.api';
import { PortfolioCard } from '@components/portfolio/PortfolioCard';
import { Input } from '@components/ui/Input';
import { Spinner } from '@components/ui/Spinner';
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

      <div className="mt-3 flex flex-wrap gap-2">
        {QUICK_FILTERS.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => setStyle((prev) => (prev === term ? '' : term))}
            className={`rounded-full px-3 py-1 text-xs transition ${
              style === term ? 'bg-gold-500 text-obsidian-950' : 'bg-obsidian-800 text-ivory-300 hover:bg-obsidian-700'
            }`}
          >
            {term}
          </button>
        ))}
      </div>

      {garmentType && (
        <button type="button" onClick={() => setGarmentType('')} className="mt-2 text-xs text-ivory-500 hover:text-gold-300">
          Clear garment type: {garmentType} ✕
        </button>
      )}

      <div className="mt-6">
        {isLoading ? (
          <Spinner label="Loading portfolios…" />
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-ivory-500">No portfolio projects match your filters.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {items.map((project) => (
              <PortfolioCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>

      {hasMore && (
        <button type="button" onClick={loadMore} className="mx-auto mt-6 block text-xs text-ivory-500 hover:text-gold-300">
          Load more portfolios
        </button>
      )}
    </div>
  );
}
