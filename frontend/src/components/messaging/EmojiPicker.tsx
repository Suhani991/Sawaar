const EMOJIS = ['👍', '❤️', '🔥', '😂', '😮', '😢', '🙌', '🎉'];

interface EmojiPickerProps {
  onPick: (emoji: string) => void;
}

/** A minimal fixed-set reaction picker — not a full emoji keyboard, just the common reactions. */
export function EmojiPicker({ onPick }: EmojiPickerProps) {
  return (
    <div className="flex gap-1 rounded-xl bg-obsidian-800 p-2 shadow-lg ring-1 ring-obsidian-600">
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onPick(emoji)}
          className="rounded-md px-1.5 py-1 text-base transition hover:bg-obsidian-700"
          aria-label={`React with ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
