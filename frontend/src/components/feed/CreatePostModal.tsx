import { useEffect, useRef, useState } from 'react';
import { Button } from '@components/ui/Button';
import { TextArea } from '@components/ui/TextArea';
import { Select } from '@components/ui/Select';
import { Card } from '@components/ui/Card';
import { ImagePreview } from '@components/portfolio/ImagePreview';
import { VideoPreview } from '@components/portfolio/VideoPreview';
import { postApi } from '@/api/post.api';
import { getApiErrorMessage } from '@utils/apiError';
import { parseCommaList } from '@utils/parseCommaList';
import { POST_TYPES, POST_TYPE_LABELS, type Post, type PostVisibility } from '@/types/feed.types';

interface PendingFile {
  file: File;
  previewUrl: string;
}

interface CreatePostModalProps {
  onClose: () => void;
  onCreated: (post: Post) => void;
}

const MAX_FILES = 10;

export function CreatePostModal({ onClose, onCreated }: CreatePostModalProps) {
  const [postType, setPostType] = useState<(typeof POST_TYPES)[number]>('fashion_showcase');
  const [text, setText] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>('public');
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      pending.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleFilesSelected(fileList: FileList | null): void {
    if (!fileList) return;
    const files = Array.from(fileList).slice(0, MAX_FILES - pending.length);
    setPending((current) => [...current, ...files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }))]);
    if (inputRef.current) inputRef.current.value = '';
  }

  function handleRemove(index: number): void {
    setPending((current) => {
      URL.revokeObjectURL(current[index].previewUrl);
      return current.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(status: 'draft' | 'published'): Promise<void> {
    if (!text.trim() && pending.length === 0) {
      setError('Add some text or at least one image/video.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const post = await postApi.createPost(
        {
          postType,
          text: text.trim() || undefined,
          hashtags: hashtags ? parseCommaList(hashtags) : undefined,
          visibility,
          status,
        },
        pending.map((item) => item.file),
      );
      pending.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      onCreated(post);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create the post.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-obsidian-950/80 px-4 py-10">
      <Card className="w-full max-w-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-gold-400">New Post</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ivory-400 hover:text-ivory-100">
            ×
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          <Select
            label="Post type"
            value={postType}
            onChange={(event) => setPostType(event.target.value as (typeof POST_TYPES)[number])}
          >
            {POST_TYPES.map((type) => (
              <option key={type} value={type}>
                {POST_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>

          <TextArea
            label="Caption"
            placeholder="Tell the story behind this work…"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-obsidian-500 bg-obsidian-800/50 px-6 py-8 text-center transition-colors hover:border-gold-500/50">
            <span className="text-sm text-ivory-300">Click to add images or videos</span>
            <span className="text-xs text-ivory-600">Up to {MAX_FILES} files</span>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
              multiple
              className="sr-only"
              onChange={(event) => handleFilesSelected(event.target.files)}
            />
          </label>

          {pending.length > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {pending.map((item, index) =>
                item.file.type.startsWith('video/') ? (
                  <VideoPreview key={item.previewUrl} src={item.previewUrl} onRemove={() => handleRemove(index)} />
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

          <input
            className="rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-50 placeholder:text-ivory-600 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500"
            placeholder="Hashtags (comma-separated): couture, sustainable"
            value={hashtags}
            onChange={(event) => setHashtags(event.target.value)}
          />

          <Select label="Visibility" value={visibility} onChange={(event) => setVisibility(event.target.value as PostVisibility)}>
            <option value="public">Public — visible to everyone</option>
            <option value="followers">Followers only</option>
          </Select>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => handleSubmit('draft')} isLoading={isSubmitting}>
              Save draft
            </Button>
            <Button onClick={() => handleSubmit('published')} isLoading={isSubmitting}>
              Publish
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
