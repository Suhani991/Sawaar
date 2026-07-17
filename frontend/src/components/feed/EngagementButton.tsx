import { useState } from 'react';
import { cn } from '@utils/cn';

interface EngagementButtonProps {
  active: boolean;
  count: number;
  activeGlyph: string;
  inactiveGlyph: string;
  label: string;
  onToggle: () => Promise<boolean>;
}

/**
 * Shared optimistic toggle behavior for Like/Bookmark — flips immediately on
 * click, then reconciles with the server's actual result (rolling back on
 * failure) rather than waiting a round-trip before showing any feedback,
 * since that's the one interaction users expect to feel instant.
 */
export function EngagementButton({
  active,
  count,
  activeGlyph,
  inactiveGlyph,
  label,
  onToggle,
}: EngagementButtonProps) {
  const [isActive, setIsActive] = useState(active);
  const [displayCount, setDisplayCount] = useState(count);
  const [isPending, setIsPending] = useState(false);

  async function handleClick(): Promise<void> {
    if (isPending) return;
    setIsPending(true);
    const previousActive = isActive;
    const previousCount = displayCount;
    setIsActive(!previousActive);
    setDisplayCount(previousActive ? previousCount - 1 : previousCount + 1);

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
        'inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm transition-colors disabled:opacity-60',
        isActive ? 'text-gold-400' : 'text-ivory-300 hover:text-gold-300',
      )}
    >
      <span aria-hidden="true">{isActive ? activeGlyph : inactiveGlyph}</span>
      <span>{displayCount}</span>
    </button>
  );
}
