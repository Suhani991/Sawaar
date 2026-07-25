interface UnreadBadgeProps {
  count: number;
}

export function UnreadBadge({ count }: UnreadBadgeProps) {
  if (count <= 0) {
    return null;
  }
  return (
    <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-charcoal px-1.5 py-0.5 text-[11px] font-semibold text-ivory">
      {count > 99 ? '99+' : count}
    </span>
  );
}
