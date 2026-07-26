interface TypingIndicatorProps {
  names: string[];
}

export function TypingIndicator({ names }: TypingIndicatorProps) {
  if (names.length === 0) {
    return null;
  }
  const text =
    names.length === 1
      ? `${names[0]} is typing`
      : names.length === 2
        ? `${names[0]} and ${names[1]} are typing`
        : `${names.length} people are typing`;
  return (
    <div className="flex items-center gap-1.5 px-4 py-1 text-xs italic text-stone">
      <span>{text}</span>
      <span className="flex items-center gap-0.5" aria-hidden="true">
        <span className="h-1 w-1 animate-bounce rounded-full bg-stone [animation-delay:0ms]" />
        <span className="h-1 w-1 animate-bounce rounded-full bg-stone [animation-delay:150ms]" />
        <span className="h-1 w-1 animate-bounce rounded-full bg-stone [animation-delay:300ms]" />
      </span>
    </div>
  );
}
