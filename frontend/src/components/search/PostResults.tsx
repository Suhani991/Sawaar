import { useEffect, useState } from 'react';
import { searchApi } from '@/api/search.api';
import { PostCard } from '@components/feed/PostCard';
import { Input } from '@components/ui/Input';
import { EmptyState, Skeleton } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import type { Post } from '@/types/feed.types';

interface PostResultsProps {
  initialQuery: string;
}

export function PostResults({ initialQuery }: PostResultsProps) {
  const [q, setQ] = useState(initialQuery);
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!q.trim()) {
      setItems([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    searchApi
      .searchPosts(q)
      .then((result) => {
        setItems(result.items);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not search posts.')))
      .finally(() => setIsLoading(false));
  }, [q]);

  function loadMore(): void {
    if (!cursor || !q.trim()) return;
    searchApi
      .searchPosts(q, { cursor })
      .then((result) => {
        setItems((prev) => [...prev, ...result.items]);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch(() => undefined);
  }

  return (
    <div>
      <Input placeholder="Search feed posts…" value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="mt-6 space-y-4">
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-terracotta">{error}</p>
        ) : !q.trim() ? (
          <EmptyState title="Search feed posts" description="Type something above to search across the community feed." className="py-16" />
        ) : items.length === 0 ? (
          <EmptyState title="No posts found" description="Try a different search term." className="py-16" />
        ) : (
          items.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>

      {hasMore && (
        <button type="button" onClick={loadMore} className="mx-auto mt-6 block text-xs text-stone transition-colors duration-150 hover:text-clay">
          Load more posts
        </button>
      )}
    </div>
  );
}
