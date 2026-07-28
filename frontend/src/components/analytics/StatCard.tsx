import type { LucideIcon } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { Icon } from '@design-system/components';
import { cn } from '@utils/cn';

interface StatCardProps {
  label: string;
  value: number | string;
  /** Signed percentage vs. a named prior period; omitted when there's no baseline to compare against. */
  deltaPct?: number | null;
  icon?: LucideIcon;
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
export function StatCard({ label, value, deltaPct, icon, className }: StatCardProps) {
  const displayValue = typeof value === 'number' ? formatCompact(value) : value;
  const hasDelta = deltaPct !== undefined && deltaPct !== null && deltaPct !== 0;

  return (
    <Card className={cn('hover-lift text-center', className)}>
      {icon && (
        <span className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-sand text-clay">
          <Icon icon={icon} size="sm" />
        </span>
      )}
      <p className="font-display text-3xl font-semibold text-clay">{displayValue}</p>
      <p className="mt-1 text-xs text-stone">{label}</p>
      {hasDelta && (
        <p className={cn('mt-1 text-xs font-medium', deltaPct! > 0 ? 'text-sage' : 'text-terracotta')}>
          {deltaPct! > 0 ? '▲' : '▼'} {Math.abs(deltaPct!)}%
        </p>
      )}
    </Card>
  );
}
