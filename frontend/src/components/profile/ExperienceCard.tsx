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
    <div className="border-l-2 border-gold-700/50 pl-4">
      <p className="font-medium text-ivory-50">{entry.title}</p>
      <p className="text-sm text-gold-400">{entry.company}</p>
      <p className="text-xs text-ivory-600">{formatRange(entry.from, entry.to)}</p>
      {entry.description && <p className="mt-1 text-sm text-ivory-400">{entry.description}</p>}
    </div>
  );
}
