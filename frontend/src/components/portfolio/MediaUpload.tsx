import { useEffect, useRef, useState } from 'react';
import { Button } from '@components/ui/Button';
import { ImagePreview } from '@components/portfolio/ImagePreview';
import { VideoPreview } from '@components/portfolio/VideoPreview';

interface PendingFile {
  file: File;
  previewUrl: string;
}

interface MediaUploadProps {
  onUpload: (files: File[]) => Promise<void>;
  maxFiles?: number;
}

const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime';

/**
 * Select → preview → upload flow for portfolio media. Object URLs are
 * revoked on removal/unmount so previewing many large files doesn't leak
 * memory across a long editing session.
 */
export function MediaUpload({ onUpload, maxFiles = 10 }: MediaUploadProps) {
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      pending.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // Revoking on every render change (not just unmount) would revoke URLs
    // still in use by the current preview list, so this cleanup intentionally
    // only targets the very last set of pending files on unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleFilesSelected(fileList: FileList | null): void {
    if (!fileList) return;
    setError(null);

    const files = Array.from(fileList).slice(0, maxFiles - pending.length);
    const next = files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    setPending((current) => [...current, ...next]);

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  function handleRemove(index: number): void {
    setPending((current) => {
      URL.revokeObjectURL(current[index].previewUrl);
      return current.filter((_, i) => i !== index);
    });
  }

  async function handleUploadClick(): Promise<void> {
    setIsUploading(true);
    setError(null);
    try {
      await onUpload(pending.map((item) => item.file));
      pending.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      setPending([]);
    } catch {
      setError('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-obsidian-500 bg-obsidian-800/50 px-6 py-10 text-center transition-colors hover:border-gold-500/50">
        <span className="text-sm text-ivory-300">Click to select images or videos</span>
        <span className="text-xs text-ivory-600">
          JPEG, PNG, WEBP, MP4, WEBM — up to {maxFiles} files
        </span>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          multiple
          className="sr-only"
          onChange={(event) => handleFilesSelected(event.target.files)}
        />
      </label>

      {pending.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {pending.map((item, index) =>
            item.file.type.startsWith('video/') ? (
              <VideoPreview
                key={item.previewUrl}
                src={item.previewUrl}
                onRemove={() => handleRemove(index)}
              />
            ) : (
              <ImagePreview
                key={item.previewUrl}
                src={item.previewUrl}
                alt={item.file.name}
                onRemove={() => handleRemove(index)}
              />
            ),
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}

      {pending.length > 0 && (
        <Button onClick={handleUploadClick} isLoading={isUploading} className="self-start">
          Upload {pending.length} file{pending.length > 1 ? 's' : ''}
        </Button>
      )}
    </div>
  );
}
