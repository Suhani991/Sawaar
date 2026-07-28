import { cn } from '@utils/cn';

export type ActivityPeriod = 'week' | 'month';

interface PeriodToggleProps {
  value: ActivityPeriod;
  onChange: (period: ActivityPeriod) => void;
}

const OPTIONS: Array<{ value: ActivityPeriod; label: string }> = [
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
];

/** Both windows are already returned in one response (see MetricsAggregatorService's fixed trailing windows) — this just switches which series the chart displays, no extra request. */
export function PeriodToggle({ value, onChange }: PeriodToggleProps) {
  return (
    <div className="flex gap-1.5">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150',
            value === option.value
              ? 'bg-charcoal text-ivory'
              : 'bg-linen text-stone hover:bg-sand',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
