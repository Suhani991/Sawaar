import type { Attachment } from '@/types/messaging.types';

interface AttachmentPreviewProps {
  attachment: Attachment;
}

export function AttachmentPreview({ attachment }: AttachmentPreviewProps) {
  if (attachment.type === 'image') {
    return (
      <a href={attachment.url} target="_blank" rel="noreferrer" className="block">
        <img
          src={attachment.url}
          alt={attachment.filename}
          className="max-h-60 max-w-full rounded-lg object-cover"
        />
      </a>
    );
  }
  if (attachment.type === 'video') {
    return <video src={attachment.url} controls className="max-h-60 max-w-full rounded-lg" />;
  }
  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-2 rounded-lg bg-obsidian-700 px-3 py-2 text-sm text-gold-300 hover:underline"
    >
      📎 {attachment.filename}
    </a>
  );
}
