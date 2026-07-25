import { cn } from '@utils/cn';

interface VideoPreviewProps {
  src: string;
  posterUrl?: string | null;
  className?: string;
  onRemove?: () => void;
}

export function VideoPreview({ src, posterUrl, className, onRemove }: VideoPreviewProps) {
  return (
    <div
      className={cn(
        'group relative aspect-square overflow-hidden rounded-lg bg-sand',
        className,
      )}
    >
      <video
        src={src}
        poster={posterUrl ?? undefined}
        controls
        className="h-full w-full object-cover"
      />
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ivory/80 text-charcoal opacity-0 transition-opacity hover:text-terracotta group-hover:opacity-100"
          aria-label="Remove video"
        >
          ×
        </button>
      )}
    </div>
  );
}
