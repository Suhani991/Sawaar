import { cn } from '@design-system/utilities';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASS: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-18 w-18 text-lg',
};

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: AvatarSize;
  status?: 'online' | 'offline';
  className?: string;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

/** A photo avatar with a graceful initials fallback and an optional online/offline dot. */
export function Avatar({ src, name, size = 'md', status, className }: AvatarProps) {
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={cn('rounded-full object-cover ring-1 ring-beige', SIZE_CLASS[size])}
        />
      ) : (
        <span
          className={cn(
            'flex items-center justify-center rounded-full bg-sand font-medium text-clay ring-1 ring-beige',
            SIZE_CLASS[size],
          )}
        >
          {initialsOf(name)}
        </span>
      )}
      {status && (
        <span
          className={cn(
            'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-ivory',
            status === 'online' ? 'bg-sage' : 'bg-stone/60',
          )}
          aria-hidden="true"
        />
      )}
    </span>
  );
}
