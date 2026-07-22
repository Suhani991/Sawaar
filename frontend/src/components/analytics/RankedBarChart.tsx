import type { RankedTerm } from '@/types/analytics.types';

interface RankedBarChartProps {
  data: RankedTerm[];
  emptyMessage?: string;
}

const BAR_HEIGHT = 8;

/**
 * Horizontal ranked bars — the form for "Top N" lists (topSkills,
 * popularCategories, trendingColors/Fabrics/Styles, mostSearchedSkills, the
 * hiring funnel). One hue for every bar (magnitude, not identity — a value
 * ramp on nominal categories would double-encode length as color); values
 * sit at the bar tip in ivory text, never gated behind a hover tooltip.
 * Mirrors `TrendBars` (trend/TrendBars.tsx) exactly, generalized to a
 * `{term, count}` shape instead of TrendPulse's `{label, value, max}`.
 */
export function RankedBarChart({ data, emptyMessage = 'Nothing to show yet.' }: RankedBarChartProps) {
  if (data.length === 0) {
    return <p className="text-xs text-ivory-600">{emptyMessage}</p>;
  }

  const max = Math.max(...data.map((row) => row.count), 1);

  return (
    <ul className="flex flex-col gap-2.5">
      {data.map((row) => {
        const ratio = Math.max(0, Math.min(1, row.count / max));
        return (
          <li key={row.term} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-2">
            <span className="truncate text-xs text-ivory-400" title={row.term}>
              {row.term}
            </span>

            <span className="w-full overflow-hidden rounded-full bg-obsidian-700" style={{ height: BAR_HEIGHT }}>
              <span className="block h-full rounded-r-[4px] bg-gold-500" style={{ width: `${ratio * 100}%` }} />
            </span>

            <span className="text-right text-xs tabular-nums text-ivory-400">{row.count}</span>
          </li>
        );
      })}
    </ul>
  );
}
