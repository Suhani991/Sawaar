import { cn } from '@utils/cn';
import type { ReactionSummary } from '@/types/messaging.types';

interface ReactionBarProps {
  reactions: ReactionSummary[];
  onToggle: (emoji: string) => void;
}

export function ReactionBar({ reactions, onToggle }: ReactionBarProps) {
  if (reactions.length === 0) {
    return null;
  }
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {reactions.map((reaction) => (
        <button
          key={reaction.emoji}
          type="button"
          onClick={() => onToggle(reaction.emoji)}
          className={cn(
            'rounded-full px-2 py-0.5 text-xs ring-1 transition',
            reaction.reactedByMe
              ? 'bg-rose-400/20 text-clay ring-clay/40'
              : 'bg-sand text-stone ring-beige hover:ring-stone/40',
          )}
        >
          {reaction.emoji} {reaction.count}
        </button>
      ))}
    </div>
  );
}
