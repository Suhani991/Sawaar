import { useState, type MouseEvent } from 'react';
import { categoricalColor, CHART_ACCENT } from '@components/analytics/chartTheme';
import type { ActivityPoint } from '@/types/analytics.types';

export interface ActivityLineSeries {
  /** Key into each point's `metrics` bag. */
  key: string;
  name: string;
}

interface ActivityLineChartProps {
  data: ActivityPoint[];
  series: ActivityLineSeries[];
  emptyMessage?: string;
}

const WIDTH = 640;
const HEIGHT = 240;
const PAD_LEFT = 40;
const PAD_RIGHT = 12;
const PAD_TOP = 12;
const PAD_BOTTOM = 28;
const PLOT_W = WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = HEIGHT - PAD_TOP - PAD_BOTTOM;
const TICK_COUNT = 4;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** Rounds a maximum up to a "clean" tick ceiling (…10, 20, 25, 50, 100, 200…) rather than an arbitrary data max. */
function niceMax(rawMax: number): number {
  if (rawMax <= 0) {
    return 1;
  }
  const magnitude = 10 ** Math.floor(Math.log10(rawMax));
  const normalized = rawMax / magnitude;
  const niceNormalized = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return niceNormalized * magnitude;
}

/**
 * Multi-series trend-over-time chart for Weekly/Monthly Activity, hiring
 * timeline, and community growth. Same construction as `TrendTimeline`
 * (hand-rolled SVG, no charting dependency, matching the rest of the app's
 * chart components): solid hairline grid, 2px lines, markers ringed in the
 * surface color, a crosshair + tooltip on hover, and a table-view twin so no
 * value is reachable only by hovering. A single series draws in the brand
 * accent with no legend (the section heading already names it); two or more
 * use the fixed categorical hue order and always render a legend.
 */
export function ActivityLineChart({ data, series, emptyMessage = 'Not enough data yet to chart this.' }: ActivityLineChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (data.length === 0 || series.length === 0) {
    return <p className="text-xs text-ivory-600">{emptyMessage}</p>;
  }

  const isSingleSeries = series.length === 1;
  const colorFor = (index: number): string => (isSingleSeries ? CHART_ACCENT : categoricalColor(index));

  const rawMax = Math.max(0, ...data.flatMap((point) => series.map((s) => point.metrics[s.key] ?? 0)));
  const max = niceMax(rawMax);
  const ticks = Array.from({ length: TICK_COUNT + 1 }, (_, i) => Math.round((max / TICK_COUNT) * i));

  const xFor = (index: number): number =>
    data.length === 1 ? PAD_LEFT + PLOT_W / 2 : PAD_LEFT + (index / (data.length - 1)) * PLOT_W;
  const yFor = (value: number): number => PAD_TOP + PLOT_H - (Math.max(0, value) / max) * PLOT_H;

  const seriesLines = series.map((s, seriesIndex) => ({
    ...s,
    color: colorFor(seriesIndex),
    points: data.map((point, index) => ({
      x: xFor(index),
      y: yFor(point.metrics[s.key] ?? 0),
      value: point.metrics[s.key] ?? 0,
    })),
  }));

  function handleMove(event: MouseEvent<SVGSVGElement>): void {
    const rect = event.currentTarget.getBoundingClientRect();
    const svgX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    let nearest = 0;
    let nearestDistance = Infinity;
    data.forEach((_, index) => {
      const distance = Math.abs(xFor(index) - svgX);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = index;
      }
    });
    setHoverIndex(nearest);
  }

  const activeX = hoverIndex !== null ? xFor(hoverIndex) : null;

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full"
          role="img"
          aria-label={`${series.map((s) => s.name).join(', ')} over ${data.length} periods.`}
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {ticks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line x1={PAD_LEFT} y1={y} x2={WIDTH - PAD_RIGHT} y2={y} stroke="var(--color-obsidian-600)" strokeWidth={1} />
                <text x={PAD_LEFT - 8} y={y + 3} textAnchor="end" className="fill-ivory-600 text-[9px] tabular-nums">
                  {tick}
                </text>
              </g>
            );
          })}

          {activeX !== null && (
            <line x1={activeX} y1={PAD_TOP} x2={activeX} y2={PAD_TOP + PLOT_H} stroke="var(--color-gold-400)" strokeOpacity={0.4} strokeWidth={1} />
          )}

          {seriesLines.map((line) => (
            <g key={line.key}>
              {line.points.length > 1 && (
                <path
                  d={line.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {line.points.map((point, index) => (
                <circle
                  key={index}
                  cx={point.x}
                  cy={point.y}
                  r={hoverIndex === index ? 5 : 4}
                  fill={line.color}
                  stroke="var(--color-obsidian-900)"
                  strokeWidth={2}
                />
              ))}
            </g>
          ))}

          <text x={PAD_LEFT} y={HEIGHT - 8} textAnchor="start" className="fill-ivory-600 text-[9px]">
            {formatDate(data[0].periodStart)}
          </text>
          {data.length > 1 && (
            <text x={WIDTH - PAD_RIGHT} y={HEIGHT - 8} textAnchor="end" className="fill-ivory-600 text-[9px]">
              {formatDate(data[data.length - 1].periodStart)}
            </text>
          )}
        </svg>

        {hoverIndex !== null && activeX !== null && (
          <div
            className="glass-panel pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg px-2.5 py-1.5 text-xs"
            style={{ left: `${(activeX / WIDTH) * 100}%`, top: `${(yFor(rawMax) / HEIGHT) * 100}%` }}
          >
            <p className="text-ivory-600">{formatDate(data[hoverIndex].periodStart)}</p>
            {seriesLines.map((line) => (
              <p key={line.key} className="flex items-center gap-1.5 font-medium text-ivory-50">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: line.color }} aria-hidden="true" />
                {line.name}: {line.points[hoverIndex].value}
              </p>
            ))}
          </div>
        )}
      </div>

      {!isSingleSeries && (
        <div className="mt-2 flex flex-wrap gap-3" data-testid="chart-legend">
          {seriesLines.map((line) => (
            <span key={line.key} className="flex items-center gap-1.5 text-xs text-ivory-400">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: line.color }} aria-hidden="true" />
              {line.name}
            </span>
          ))}
        </div>
      )}

      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-ivory-600 hover:text-gold-400">View data</summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead>
            <tr className="text-ivory-600">
              <th scope="col" className="py-1 font-normal">
                Date
              </th>
              {series.map((s) => (
                <th key={s.key} scope="col" className="py-1 font-normal">
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-ivory-400">
            {data.map((point) => (
              <tr key={point.periodStart}>
                <td className="py-1">{formatDate(point.periodStart)}</td>
                {series.map((s) => (
                  <td key={s.key} className="py-1 tabular-nums">
                    {point.metrics[s.key] ?? 0}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
