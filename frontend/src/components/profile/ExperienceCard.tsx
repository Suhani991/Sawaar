import type { ExperienceEntry } from '@/types/profile.types';

const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });

function formatRange(from: string, to?: string): string {
  const fromLabel = dateFormatter.format(new Date(from));
  const toLabel = to ? dateFormatter.format(new Date(to)) : 'Present';
  return `${fromLabel} — ${toLabel}`;
}

interface ExperienceCardProps {
  entry: ExperienceEntry;
}

export function ExperienceCard({ entry }: ExperienceCardProps) {
  return (
    <div className="border-l-2 border-clay/50 pl-4">
      <p className="font-medium text-charcoal">{entry.title}</p>
      <p className="text-sm text-clay">{entry.company}</p>
      <p className="text-xs text-stone">{formatRange(entry.from, entry.to)}</p>
      {entry.description && <p className="mt-1 text-sm text-stone">{entry.description}</p>}
    </div>
  );
}
