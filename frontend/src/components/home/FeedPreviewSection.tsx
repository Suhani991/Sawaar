import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { postApi } from '@/api/post.api';
import { PostCard } from '@components/feed/PostCard';
import { EmptyState, Icon, Skeleton } from '@design-system/components';
import { SectionWrapper } from '@design-system/layouts';
import { getApiErrorMessage } from '@utils/apiError';
import { ROUTES } from '@constants/routes.constants';
import type { Post } from '@/types/feed.types';

const PREVIEW_COUNT = 3;

interface FeedPreviewSectionProps {
  /** Personalized "For You" feed for designers with a following graph; everyone else sees the latest published work. */
  useRecommended: boolean;
}

/** A compact preview of the Community Feed — same `PostCard`/API the full Feed page uses, just capped and linked onward. */
export function FeedPreviewSection({ useRecommended }: FeedPreviewSectionProps) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchFeed = useRecommended ? postApi.getRecommendedFeed({}) : postApi.getLatestFeed({});
    fetchFeed
      .then((result) => {
        if (!cancelled) setPosts(result.items.slice(0, PREVIEW_COUNT));
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err, 'Could not load the feed.'));
      });
    return () => {
      cancelled = true;
    };
  }, [useRecommended]);

  return (
    <SectionWrapper
      eyebrow="Active Feed"
      title="From the Community"
      action={
        <Link
          to={ROUTES.FEED}
          className="inline-flex items-center gap-1 text-sm font-medium text-clay hover:underline"
        >
          View Full Feed <Icon icon={ArrowRight} size="xs" />
        </Link>
      }
    >
      {error ? (
        <p className="text-sm text-terracotta">{error}</p>
      ) : posts === null ? (
        <div className="flex flex-col gap-6">
          {Array.from({ length: PREVIEW_COUNT }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-2xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState title="Nothing here yet" description="Follow more designers or check back soon for fresh work." />
      ) : (
        <div className="flex flex-col gap-6">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </SectionWrapper>
  );
}
