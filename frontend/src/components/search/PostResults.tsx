import { useEffect, useState } from 'react';
import { searchApi } from '@/api/search.api';
import { PostCard } from '@components/feed/PostCard';
import { Input } from '@components/ui/Input';
import { Spinner } from '@components/ui/Spinner';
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
          <Spinner label="Searching posts…" />
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : !q.trim() ? (
          <p className="text-sm text-ivory-500">Type something to search feed posts.</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-ivory-500">No posts match your search.</p>
        ) : (
          items.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>

      {hasMore && (
        <button type="button" onClick={loadMore} className="mx-auto mt-6 block text-xs text-ivory-500 hover:text-gold-300">
          Load more posts
        </button>
      )}
    </div>
  );
}
