import { cn } from '@utils/cn';

interface ImagePreviewProps {
  src: string;
  alt: string;
  className?: string;
  onRemove?: () => void;
}

/** Renders either a local object URL (pre-upload preview) or a remote Cloudinary URL. */
export function ImagePreview({ src, alt, className, onRemove }: ImagePreviewProps) {
  return (
    <div
      className={cn(
        'group relative aspect-square overflow-hidden rounded-lg bg-obsidian-700',
        className,
      )}
    >
      <img src={src} alt={alt} className="h-full w-full object-cover" />
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-obsidian-950/80 text-ivory-200 opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
          aria-label={`Remove ${alt}`}
        >
          ×
        </button>
      )}
    </div>
  );
}
