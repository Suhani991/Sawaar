import type { SharePreview, SharePreviewKind } from '@/types/messaging.types';

const KIND_LABEL: Record<SharePreviewKind, string> = {
  portfolio: 'Portfolio',
  job: 'Job',
  collaboration: 'Collaboration',
  ai_analysis: 'AI Analysis',
};

interface SharePreviewCardProps {
  share: SharePreview;
}

export function SharePreviewCard({ share }: SharePreviewCardProps) {
  return (
    <div className="mt-1 flex gap-3 rounded-lg border border-beige bg-linen/60 p-2">
      {share.imageUrl && (
        <img src={share.imageUrl} alt="" aria-hidden="true" className="h-14 w-14 shrink-0 rounded object-cover" />
      )}
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-wide text-clay">{KIND_LABEL[share.kind]}</p>
        <p className="truncate text-sm text-charcoal">{share.title}</p>
        {share.subtitle && <p className="truncate text-xs text-stone">{share.subtitle}</p>}
      </div>
    </div>
  );
}
