import { Bookmark, Heart, MessageCircle, Share2 } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';
import { Tag } from '../Tag';

interface FeedCardProps {
  avatarUrl?: string | null;
  authorName: string;
  authorMeta?: string;
  timestamp: string;
  images?: string[];
  title: string;
  description?: string;
  tags?: string[];
  likeCount?: number;
  commentCount?: number;
  saveCount?: number;
  onLike?: () => void;
  onComment?: () => void;
  onSave?: () => void;
  onShare?: () => void;
  className?: string;
}

/**
 * A Pinterest-editorial feed post — avatar/byline header, a capped 3-image
 * grid with a "+N" overlay on the last tile when there are more, serif
 * title, quiet description, category tag pills, and a minimal engagement
 * row. Presentational only: handlers are optional callbacks, no API calls.
 */
export function FeedCard({
  avatarUrl,
  authorName,
  authorMeta,
  timestamp,
  images = [],
  title,
  description,
  tags = [],
  likeCount = 0,
  commentCount = 0,
  saveCount = 0,
  onLike,
  onComment,
  onSave,
  onShare,
  className,
}: FeedCardProps) {
  const visibleImages = images.slice(0, 3);
  const overflowCount = images.length - visibleImages.length;

  return (
    <article className={cn('surface rounded-2xl p-5', className)}>
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar src={avatarUrl} name={authorName} size="md" />
          <div>
            <p className="text-sm font-medium text-charcoal">{authorName}</p>
            {authorMeta && <p className="text-xs text-stone">{authorMeta}</p>}
          </div>
        </div>
        <span className="shrink-0 text-xs text-stone">{timestamp}</span>
      </header>

      {visibleImages.length > 0 && (
        <div
          className={cn(
            'mt-4 grid gap-1.5 overflow-hidden rounded-xl',
            visibleImages.length === 1 ? 'grid-cols-1' : 'grid-cols-3',
          )}
        >
          {visibleImages.map((src, index) => {
            const isLastVisible = index === visibleImages.length - 1;
            return (
              <div key={src} className="img-zoom relative aspect-square bg-sand">
                <img src={src} alt={title} className="h-full w-full object-cover" />
                {isLastVisible && overflowCount > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-charcoal/50 text-sm font-semibold text-ivory">
                    +{overflowCount}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4">
        <p className="font-display text-lg text-charcoal">{title}</p>
        {description && <p className="mt-1 text-sm text-stone">{description}</p>}
      </div>

      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {tags.map((tag, i) => (
            <Tag key={`${tag}-${i}`}>{tag}</Tag>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center gap-5 border-t border-beige pt-3 text-sm text-stone">
        <button
          type="button"
          onClick={onLike}
          aria-label="Like"
          className="flex items-center gap-1.5 transition-colors duration-150 hover:text-clay"
        >
          <Icon icon={Heart} size="sm" /> {likeCount}
        </button>
        <button
          type="button"
          onClick={onComment}
          aria-label="Comment"
          className="flex items-center gap-1.5 transition-colors duration-150 hover:text-clay"
        >
          <Icon icon={MessageCircle} size="sm" /> {commentCount}
        </button>
        <button
          type="button"
          onClick={onSave}
          aria-label="Save"
          className="flex items-center gap-1.5 transition-colors duration-150 hover:text-clay"
        >
          <Icon icon={Bookmark} size="sm" /> {saveCount}
        </button>
        <button
          type="button"
          onClick={onShare}
          className="ml-auto flex items-center gap-1.5 transition-colors duration-150 hover:text-clay"
        >
          <Icon icon={Share2} size="sm" /> Share
        </button>
      </div>
    </article>
  );
}
