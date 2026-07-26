import { FileText } from 'lucide-react';
import { Icon } from '@design-system/components';
import type { Attachment } from '@/types/messaging.types';

interface AttachmentPreviewProps {
  attachment: Attachment;
}

export function AttachmentPreview({ attachment }: AttachmentPreviewProps) {
  if (attachment.type === 'image') {
    return (
      <a href={attachment.url} target="_blank" rel="noreferrer" className="img-zoom block overflow-hidden rounded-lg">
        <img
          src={attachment.url}
          alt={attachment.filename}
          className="max-h-60 max-w-full object-cover"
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
      className="flex items-center gap-2 rounded-lg bg-sand px-3 py-2 text-sm text-clay hover:underline"
    >
      <Icon icon={FileText} size="sm" />
      {attachment.filename}
    </a>
  );
}
