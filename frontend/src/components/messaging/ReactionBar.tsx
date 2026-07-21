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
              ? 'bg-gold-500/20 text-gold-200 ring-gold-500/40'
              : 'bg-obsidian-700 text-ivory-300 ring-obsidian-600 hover:ring-ivory-500/40',
          )}
        >
          {reaction.emoji} {reaction.count}
        </button>
      ))}
    </div>
  );
}
