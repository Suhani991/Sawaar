import { useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Icon } from '@design-system/components';
import { cn } from '@utils/cn';

const POP_DURATION_MS = 220;

interface EngagementButtonProps {
  active: boolean;
  count: number;
  icon: LucideIcon;
  label: string;
  onToggle: () => Promise<boolean>;
}

/**
 * Shared optimistic toggle behavior for Like/Bookmark — flips immediately on
 * click, then reconciles with the server's actual result (rolling back on
 * failure) rather than waiting a round-trip before showing any feedback,
 * since that's the one interaction users expect to feel instant. The active
 * state fills the icon and gives it a brief, subtle pop — never a bounce.
 */
export function EngagementButton({ active, count, icon, label, onToggle }: EngagementButtonProps) {
  const [isActive, setIsActive] = useState(active);
  const [displayCount, setDisplayCount] = useState(count);
  const [isPending, setIsPending] = useState(false);
  const [justToggled, setJustToggled] = useState(false);
  const popTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (popTimeoutRef.current) clearTimeout(popTimeoutRef.current);
    };
  }, []);

  async function handleClick(): Promise<void> {
    if (isPending) return;
    setIsPending(true);
    const previousActive = isActive;
    const previousCount = displayCount;
    setIsActive(!previousActive);
    setDisplayCount(previousActive ? previousCount - 1 : previousCount + 1);

    if (!previousActive) {
      setJustToggled(true);
      if (popTimeoutRef.current) clearTimeout(popTimeoutRef.current);
      popTimeoutRef.current = setTimeout(() => setJustToggled(false), POP_DURATION_MS);
    }

    try {
      const result = await onToggle();
      setIsActive(result);
      setDisplayCount(previousCount + (result ? 1 : 0) - (previousActive ? 1 : 0));
    } catch {
      setIsActive(previousActive);
      setDisplayCount(previousCount);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-pressed={isActive}
      aria-label={label}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm transition-colors duration-150 hover:bg-sand/70 disabled:opacity-60',
        isActive ? 'text-clay' : 'text-stone hover:text-clay',
      )}
    >
      <Icon
        icon={icon}
        size="sm"
        fill={isActive ? 'currentColor' : 'none'}
        className={cn('transition-transform duration-200', justToggled && 'scale-125')}
      />
      <span>{displayCount}</span>
    </button>
  );
}
