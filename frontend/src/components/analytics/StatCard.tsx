import { Card } from '@components/ui/Card';
import { cn } from '@utils/cn';

interface StatCardProps {
  label: string;
  value: number | string;
  /** Signed percentage vs. a named prior period; omitted when there's no baseline to compare against. */
  deltaPct?: number | null;
  className?: string;
}

function formatCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }
  return value.toLocaleString();
}

/** The KPI stat-tile contract: label + value + optional signed delta badge. No sparkline — this dashboard's trend charts already cover that job. */
export function StatCard({ label, value, deltaPct, className }: StatCardProps) {
  const displayValue = typeof value === 'number' ? formatCompact(value) : value;
  const hasDelta = deltaPct !== undefined && deltaPct !== null && deltaPct !== 0;

  return (
    <Card className={cn('text-center', className)}>
      <p className="font-sans text-3xl font-semibold text-gold-400">{displayValue}</p>
      <p className="mt-1 text-xs text-ivory-500">{label}</p>
      {hasDelta && (
        <p className={cn('mt-1 text-xs font-medium', deltaPct! > 0 ? 'text-emerald-400' : 'text-red-400')}>
          {deltaPct! > 0 ? '▲' : '▼'} {Math.abs(deltaPct!)}%
        </p>
      )}
    </Card>
  );
}
