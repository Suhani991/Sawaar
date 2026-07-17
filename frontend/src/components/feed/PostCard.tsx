import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@components/ui/Badge';
import { PostTypeBadge } from '@components/feed/PostTypeBadge';
import { PostMediaCarousel } from '@components/feed/PostMediaCarousel';
import { EngagementButton } from '@components/feed/EngagementButton';
import { CommentSection } from '@components/feed/CommentSection';
import { ReportButton } from '@components/feed/ReportButton';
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
 * context, and its engagement, composed from the same glass-panel/gold/ivory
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
    <article className="glass-panel overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between px-5 pt-5">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 overflow-hidden rounded-full bg-obsidian-700">
            {profile?.photoUrl && (
              <img src={profile.photoUrl} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div>
            <Link
              to={ROUTES.PORTFOLIO_BY_USERNAME(profile?.username ?? '')}
              className="text-sm font-medium text-ivory-50 hover:text-gold-400"
            >
              {profile?.displayName ?? 'A designer'}
            </Link>
            <p className="text-xs text-ivory-500">{new Date(post.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {post.isEditorsPick && <Badge tone="gold">Editor&apos;s Pick</Badge>}
          <PostTypeBadge postType={post.postType} />
        </div>
      </div>

      {post.text && <p className="whitespace-pre-line px-5 pb-4 pt-3 text-sm text-ivory-100">{post.text}</p>}

      {post.media.length > 0 && (
        <div className="px-5">
          <PostMediaCarousel media={post.media} />
        </div>
      )}

      {post.hashtags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-5 pt-3">
          {post.hashtags.map((tag) => (
            <Badge key={tag} tone="neutral">
              #{tag}
            </Badge>
          ))}
        </div>
      )}

      {post.linkedProject && (
        <Link
          to={ROUTES.PORTFOLIO_DETAIL(post.linkedProject.id)}
          className="mx-5 mt-3 flex items-center justify-between rounded-lg border border-obsidian-500 bg-obsidian-800/60 px-3 py-2 text-xs text-ivory-300 hover:border-gold-400/40"
        >
          <span>Linked project: {post.linkedProject.title}</span>
          {post.linkedProject.latestTrendScore && (
            <span className="text-gold-400">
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

      <div className="mt-4 flex items-center justify-between border-t border-obsidian-600/60 px-5 py-3">
        <div className="flex items-center gap-1">
          <EngagementButton
            active={post.likedByMe}
            count={post.likesCount}
            activeGlyph="♥"
            inactiveGlyph="♡"
            label="Like post"
            onToggle={async () => (await interactionApi.toggleLike('post', post.id)).liked}
          />
          <button
            type="button"
            onClick={() => setCommentsOpen((open) => !open)}
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm text-ivory-300 hover:text-gold-300"
          >
            <span aria-hidden="true">💬</span>
            <span>{post.commentsCount}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm text-ivory-300 hover:text-gold-300"
          >
            <span aria-hidden="true">↗</span>
            <span>{shareCount}</span>
          </button>
        </div>
        <div className="flex items-center gap-1">
          <EngagementButton
            active={post.bookmarkedByMe}
            count={post.bookmarksCount}
            activeGlyph="🔖"
            inactiveGlyph="⌸"
            label="Bookmark post"
            onToggle={async () => (await interactionApi.toggleBookmark('post', post.id)).bookmarked}
          />
          {!isOwnPost && <ReportButton targetType="post" targetId={post.id} />}
        </div>
      </div>

      {commentsOpen && (
        <div className="border-t border-obsidian-600/60 px-5 py-4">
          <CommentSection targetType="post" targetId={post.id} />
        </div>
      )}
    </article>
  );
}
