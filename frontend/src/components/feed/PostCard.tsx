import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Heart, MessageCircle, Share2 } from 'lucide-react';
import { Badge } from '@components/ui/Badge';
import { PostTypeBadge } from '@components/feed/PostTypeBadge';
import { PostMediaCarousel } from '@components/feed/PostMediaCarousel';
import { EngagementButton } from '@components/feed/EngagementButton';
import { CommentSection } from '@components/feed/CommentSection';
import { ReportButton } from '@components/feed/ReportButton';
import { Icon } from '@design-system/components';
import { useAuthorProfile } from '@hooks/useAuthorProfile';
import { useAuth } from '@hooks/useAuth';
import { interactionApi } from '@/api/interaction.api';
import { postApi } from '@/api/post.api';
import { ROUTES } from '@constants/routes.constants';
import type { Post } from '@/types/feed.types';

interface PostCardProps {
  post: Post;
}

/**
 * The editorial unit of the Community Feed — one designer's work, its AI
 * context, and its engagement, composed from the same surface/gold/ivory
 * primitives as every other module rather than an Instagram-style flat tile.
 */
export function PostCard({ post }: PostCardProps) {
  const { user } = useAuth();
  const { profile } = useAuthorProfile(post.authorId);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareCount, setShareCount] = useState(post.sharesCount);
  const isOwnPost = user?.id === post.authorId;

  async function handleShare(): Promise<void> {
    setShareCount((count) => count + 1);
    try {
      await postApi.sharePost(post.id);
      await navigator.clipboard?.writeText(`${window.location.origin}${ROUTES.PORTFOLIO_MY}`);
    } catch {
      setShareCount((count) => count - 1);
    }
  }

  return (
    <article className="surface overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between px-5 pt-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 overflow-hidden rounded-full bg-sand ring-1 ring-beige/70">
            {profile?.photoUrl && (
              <img src={profile.photoUrl} alt={profile.displayName} className="h-full w-full object-cover" />
            )}
          </div>
          <div>
            <Link
              to={ROUTES.PORTFOLIO_BY_USERNAME(profile?.username ?? '')}
              className="font-display text-base text-charcoal transition-colors duration-150 hover:text-clay"
            >
              {profile?.displayName ?? 'A designer'}
            </Link>
            <p className="text-xs text-stone">{new Date(post.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {post.isEditorsPick && <Badge tone="gold">Editor&apos;s Pick</Badge>}
          <PostTypeBadge postType={post.postType} />
        </div>
      </div>

      {post.text && <p className="whitespace-pre-line px-5 pb-4 pt-3 text-base leading-relaxed text-charcoal">{post.text}</p>}

      {post.media.length > 0 && (
        <div className="px-5">
          <PostMediaCarousel media={post.media} />
        </div>
      )}

      {post.hashtags.length > 0 && (
        <div className="flex flex-wrap gap-2 px-5 pt-3.5">
          {post.hashtags.map((tag, i) => (
            <Badge key={`${tag}-${i}`} tone="neutral">
              #{tag}
            </Badge>
          ))}
        </div>
      )}

      {post.linkedProject && (
        <Link
          to={ROUTES.PORTFOLIO_DETAIL(post.linkedProject.id)}
          className="surface-sunken mx-5 mt-3 flex items-center justify-between rounded-lg px-3 py-2 text-xs text-stone transition-colors duration-150 hover:text-clay"
        >
          <span>
            <span className="text-eyebrow">From the lookbook </span> {post.linkedProject.title}
          </span>
          {post.linkedProject.latestTrendScore && (
            <span className="text-clay">
              Trend {Math.round(post.linkedProject.latestTrendScore.score)}
            </span>
          )}
        </Link>
      )}

      {post.linkedProject && post.linkedProject.aggregateAiTags.garmentTypes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-5 pt-2">
          {post.linkedProject.aggregateAiTags.garmentTypes.map((garment) => (
            <Badge key={garment} tone="gold">
              {garment}
            </Badge>
          ))}
          {post.linkedProject.aggregateAiTags.colorPalette.map((color) => (
            <Badge key={color} tone="neutral">
              {color}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-beige px-5 py-3">
        <div className="flex items-center gap-1">
          <EngagementButton
            active={post.likedByMe}
            count={post.likesCount}
            icon={Heart}
            label="Like post"
            onToggle={async () => (await interactionApi.toggleLike('post', post.id)).liked}
          />
          <button
            type="button"
            onClick={() => setCommentsOpen((open) => !open)}
            aria-label="Comment on post"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm text-stone transition-colors duration-150 hover:bg-sand/70 hover:text-clay"
          >
            <Icon icon={MessageCircle} size="sm" />
            <span>{post.commentsCount}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share post"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm text-stone transition-colors duration-150 hover:bg-sand/70 hover:text-clay"
          >
            <Icon icon={Share2} size="sm" />
            <span>{shareCount}</span>
          </button>
        </div>
        <div className="flex items-center gap-1">
          <EngagementButton
            active={post.bookmarkedByMe}
            count={post.bookmarksCount}
            icon={Bookmark}
            label="Bookmark post"
            onToggle={async () => (await interactionApi.toggleBookmark('post', post.id)).bookmarked}
          />
          {!isOwnPost && <ReportButton targetType="post" targetId={post.id} />}
        </div>
      </div>

      {commentsOpen && (
        <div className="border-t border-beige/60 px-5 py-4">
          <CommentSection targetType="post" targetId={post.id} />
        </div>
      )}
    </article>
  );
}
