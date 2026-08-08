import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Icon } from '@design-system/components';
import { cn } from '@utils/cn';
import type { PostMedia } from '@/types/feed.types';

interface PostMediaCarouselProps {
  media: PostMedia[];
}

/**
 * The one genuinely new visual primitive this module needs — Portfolio's
 * media gallery renders every item in a grid rather than paging through them
 * one at a time, which doesn't read as an editorial "single image, swipe for
 * more" feed card. Reuses ImagePreview/VideoPreview's exact surface
 * conventions (aspect ratio, rounded corners, obsidian background) rather
 * than inventing new markup for the slide itself.
 */
export function PostMediaCarousel({ media }: PostMediaCarouselProps) {
  const [index, setIndex] = useState(0);

  if (media.length === 0) {
    return null;
  }

  const current = media[index];
  const hasMultiple = media.length > 1;

  function goTo(next: number): void {
    setIndex((next + media.length) % media.length);
  }

  return (
    <div className="group relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-beige/50 bg-sand shadow-whisper">
      {current.type === 'video' ? (
        <video src={current.url} controls className="h-full w-full object-cover" />
      ) : (
        <img
          key={current.publicId}
          src={current.url}
          alt=""
          className="animate-fade-in h-full w-full object-cover"
        />
      )}

      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous media"
            className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/70 text-charcoal opacity-0 transition-opacity duration-150 group-hover:opacity-100"
          >
            <Icon icon={ChevronLeft} size="sm" />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next media"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/70 text-charcoal opacity-0 transition-opacity duration-150 group-hover:opacity-100"
          >
            <Icon icon={ChevronRight} size="sm" />
          </button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {media.map((item, i) => (
              <span
                key={item.publicId}
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-colors',
                  i === index ? 'bg-rose-400' : 'bg-charcoal/40',
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
