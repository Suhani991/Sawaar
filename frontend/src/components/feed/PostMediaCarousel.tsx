import { useState } from 'react';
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
    <div className="group relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-obsidian-700">
      {current.type === 'video' ? (
        <video src={current.url} controls className="h-full w-full object-cover" />
      ) : (
        <img src={current.url} alt="" className="h-full w-full object-cover" />
      )}

      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous media"
            className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-obsidian-950/70 text-ivory-100 opacity-0 transition-opacity group-hover:opacity-100"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next media"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-obsidian-950/70 text-ivory-100 opacity-0 transition-opacity group-hover:opacity-100"
          >
            ›
          </button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {media.map((item, i) => (
              <span
                key={item.publicId}
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-colors',
                  i === index ? 'bg-gold-400' : 'bg-ivory-50/40',
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
