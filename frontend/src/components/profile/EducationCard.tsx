import type { EducationEntry } from '@/types/profile.types';

const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });

function formatRange(from: string, to?: string): string {
  const fromLabel = dateFormatter.format(new Date(from));
  const toLabel = to ? dateFormatter.format(new Date(to)) : 'Present';
  return `${fromLabel} — ${toLabel}`;
}

interface EducationCardProps {
  entry: EducationEntry;
}

export function EducationCard({ entry }: EducationCardProps) {
  return (
    <div className="border-l-2 border-clay/50 pl-4">
      <p className="font-medium text-charcoal">{entry.degree}</p>
      <p className="text-sm text-clay">{entry.institute}</p>
      <p className="text-xs text-stone">{formatRange(entry.from, entry.to)}</p>
    </div>
  );
}
