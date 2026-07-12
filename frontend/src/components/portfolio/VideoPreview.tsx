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
        'group relative aspect-square overflow-hidden rounded-lg bg-obsidian-700',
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
          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-obsidian-950/80 text-ivory-200 opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
          aria-label="Remove video"
        >
          ×
        </button>
      )}
    </div>
  );
}
