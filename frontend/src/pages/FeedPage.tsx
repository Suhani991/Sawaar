import { useCallback, useEffect, useRef, useState } from 'react';
import { Images, Plus } from 'lucide-react';
import { postApi } from '@/api/post.api';
import { useAuth } from '@hooks/useAuth';
import { Button } from '@components/ui/Button';
import { Spinner } from '@components/ui/Spinner';
import { PostCard } from '@components/feed/PostCard';
import { CreatePostModal } from '@components/feed/CreatePostModal';
import { EmptyState, Icon, Skeleton } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import type { CursorPaginatedResult } from '@sawaar/shared';
import type { FeedQuery, Post } from '@/types/feed.types';

type FeedTab = 'latest' | 'following' | 'trending' | 'recommended' | 'editors-picks';

const TABS: Array<{ key: FeedTab; label: string; requiresAuth: boolean }> = [
  { key: 'latest', label: 'Latest', requiresAuth: false },
  { key: 'following', label: 'Following', requiresAuth: true },
  { key: 'trending', label: 'Trending', requiresAuth: false },
  { key: 'recommended', label: 'For You', requiresAuth: true },
  { key: 'editors-picks', label: "Editor's Picks", requiresAuth: false },
];

function fetchFeed(tab: FeedTab, query: FeedQuery): Promise<CursorPaginatedResult<Post>> {
  switch (tab) {
    case 'following':
      return postApi.getFollowingFeed(query);
    case 'trending':
      return postApi.getTrendingFeed(query);
    case 'recommended':
      return postApi.getRecommendedFeed(query);
    case 'editors-picks':
      return postApi.getEditorsPicksFeed(query);
    default:
      return postApi.getLatestFeed(query);
  }
}

export function FeedPage() {
  const { isAuthenticated, user } = useAuth();
  const canCreatePost = isAuthenticated && user?.role === 'designer';
  const [tab, setTab] = useState<FeedTab>('latest');
  const [posts, setPosts] = useState<Post[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    fetchFeed(tab, {})
      .then((result) => {
        setPosts(result.items);
        setNextCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load the feed.')))
      .finally(() => setIsLoading(false));
  }, [tab]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore || !nextCursor) return;
    setIsLoadingMore(true);
    try {
      const result = await fetchFeed(tab, { cursor: nextCursor });
      setPosts((current) => [...current, ...result.items]);
      setNextCursor(result.nextCursor);
      setHasMore(result.hasMore);
    } catch {
      // A failed "load more" just leaves hasMore true — the sentinel will retry on next scroll.
    } finally {
      setIsLoadingMore(false);
    }
  }, [tab, hasMore, isLoadingMore, nextCursor]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: '400px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  function handlePostCreated(post: Post): void {
    setShowComposer(false);
    if (post.status === 'published' && (tab === 'latest' || tab === 'following')) {
      setPosts((current) => [post, ...current]);
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-8 sm:py-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-eyebrow">Community</p>
          <h1 className="font-display text-3xl text-charcoal">The Feed</h1>
        </div>
        {canCreatePost && (
          <Button onClick={() => setShowComposer(true)}>
            <Icon icon={Plus} size="sm" /> New Post
          </Button>
        )}
      </div>

      <div className="mb-8 flex flex-wrap gap-2 border-b border-beige pb-3">
        {TABS.filter((t) => !t.requiresAuth || isAuthenticated).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={
              tab === t.key
                ? 'rounded-full bg-rose-400/15 px-3 py-1.5 text-sm font-medium text-clay ring-1 ring-inset ring-clay/30'
                : 'rounded-full px-3 py-1.5 text-sm text-stone transition-colors duration-150 hover:text-clay'
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-6">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[28rem] w-full rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <p className="text-sm text-terracotta">{error}</p>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Images}
          title="Nothing here yet"
          description={
            tab === 'following'
              ? 'Follow more designers to see their work here.'
              : 'Check back soon for fresh work from the community.'
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}

      <div ref={sentinelRef} className="h-4" />
      {isLoadingMore && <Spinner label="Loading more…" />}

      {showComposer && (
        <CreatePostModal onClose={() => setShowComposer(false)} onCreated={handlePostCreated} />
      )}
    </section>
  );
}
