import { cn } from '@utils/cn';

interface OnlineBadgeProps {
  online: boolean;
  className?: string;
}

export function OnlineBadge({ online, className }: OnlineBadgeProps) {
  return (
    <span
      className={cn(
        'inline-block h-2.5 w-2.5 rounded-full ring-2 ring-obsidian-900',
        online ? 'bg-emerald-400' : 'bg-ivory-600/60',
        className,
      )}
      aria-label={online ? 'Online' : 'Offline'}
      title={online ? 'Online' : 'Offline'}
    />
  );
}
