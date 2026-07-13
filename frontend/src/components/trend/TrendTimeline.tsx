import { useState } from 'react';
import type { TrendHistoryPoint } from '@/types/trend.types';

interface TrendTimelineProps {
  history: TrendHistoryPoint[];
}

const WIDTH = 640;
const HEIGHT = 220;
const PAD_LEFT = 34;
const PAD_RIGHT = 12;
const PAD_TOP = 12;
const PAD_BOTTOM = 28;

const PLOT_W = WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = HEIGHT - PAD_TOP - PAD_BOTTOM;
const Y_TICKS = [0, 25, 50, 75, 100];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Trend score over time — a single series, so no legend (the heading names it).
 * 2px line, area wash at ~10%, markers ringed in the surface color so they stay
 * legible where they overlap, and solid hairline gridlines (never dashed —
 * dashing reads as "threshold" when it's just a grid).
 *
 * Hover gives a crosshair + tooltip, but the tooltip never *gates* a value: the
 * latest point is direct-labeled and a full table view sits under the chart.
 */
export function TrendTimeline({ history }: TrendTimelineProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (history.length === 0) {
    return (
      <p className="text-xs text-ivory-600">
        No history yet — your timeline builds up each time you run an analysis.
      </p>
    );
  }

  const xFor = (index: number): number => {
    if (history.length === 1) {
      return PAD_LEFT + PLOT_W / 2;
    }
    return PAD_LEFT + (index / (history.length - 1)) * PLOT_W;
  };
  const yFor = (score: number): number =>
    PAD_TOP + PLOT_H - (Math.max(0, Math.min(100, score)) / 100) * PLOT_H;

  const points = history.map((point, index) => ({
    ...point,
    x: xFor(index),
    y: yFor(point.overallScore),
  }));

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${PAD_TOP + PLOT_H} L ${points[0].x} ${PAD_TOP + PLOT_H} Z`
      : '';

  const last = points[points.length - 1];
  const active = hoverIndex !== null ? points[hoverIndex] : null;

  function handleMove(event: React.MouseEvent<SVGSVGElement>): void {
    const rect = event.currentTarget.getBoundingClientRect();
    // The SVG scales responsively, so map the pointer back into viewBox space.
    const svgX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    let nearest = 0;
    let nearestDistance = Infinity;
    points.forEach((point, index) => {
      const distance = Math.abs(point.x - svgX);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = index;
      }
    });
    setHoverIndex(nearest);
  }

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Trend score over time across ${history.length} analyses. Latest score ${last.overallScore} out of 100.`}
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {/* Recessive grid: solid hairlines, one step off the surface. */}
          {Y_TICKS.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={WIDTH - PAD_RIGHT}
                  y2={y}
                  stroke="var(--color-obsidian-600)"
                  strokeWidth={1}
                />
                <text
                  x={PAD_LEFT - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-ivory-600 text-[9px] tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="var(--color-gold-500)" fillOpacity={0.1} />}

          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--color-gold-500)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {active && (
            <line
              x1={active.x}
              y1={PAD_TOP}
              x2={active.x}
              y2={PAD_TOP + PLOT_H}
              stroke="var(--color-gold-400)"
              strokeOpacity={0.4}
              strokeWidth={1}
            />
          )}

          {points.map((point, index) => (
            <circle
              key={point.computedAt}
              cx={point.x}
              cy={point.y}
              r={hoverIndex === index ? 5 : 4}
              fill="var(--color-gold-500)"
              // 2px ring in the surface color keeps overlapping markers legible.
              stroke="var(--color-obsidian-900)"
              strokeWidth={2}
            />
          ))}

          {/* Direct-label the endpoint only — a number on every point is noise. */}
          <text
            x={Math.min(last.x + 8, WIDTH - PAD_RIGHT)}
            y={last.y - 10}
            textAnchor={last.x > WIDTH - 60 ? 'end' : 'start'}
            className="fill-ivory-200 text-[11px] font-medium"
          >
            {last.overallScore}
          </text>

          <text
            x={PAD_LEFT}
            y={HEIGHT - 8}
            textAnchor="start"
            className="fill-ivory-600 text-[9px]"
          >
            {formatDate(points[0].computedAt)}
          </text>
          {points.length > 1 && (
            <text
              x={WIDTH - PAD_RIGHT}
              y={HEIGHT - 8}
              textAnchor="end"
              className="fill-ivory-600 text-[9px]"
            >
              {formatDate(last.computedAt)}
            </text>
          )}
        </svg>

        {active && (
          <div
            className="glass-panel pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg px-2.5 py-1.5 text-xs"
            style={{ left: `${(active.x / WIDTH) * 100}%`, top: `${(active.y / HEIGHT) * 100}%` }}
          >
            <p className="font-medium text-ivory-50">{active.overallScore}/100</p>
            <p className="text-ivory-600">{formatDate(active.computedAt)}</p>
          </div>
        )}
      </div>

      {/* Table-view twin — every value stays reachable without hovering. */}
      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-ivory-600 hover:text-gold-400">
          View data
        </summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead>
            <tr className="text-ivory-600">
              <th scope="col" className="py-1 font-normal">
                Date
              </th>
              <th scope="col" className="py-1 font-normal">
                Score
              </th>
              <th scope="col" className="py-1 font-normal">
                Confidence
              </th>
              <th scope="col" className="py-1 font-normal">
                Projects
              </th>
            </tr>
          </thead>
          <tbody className="text-ivory-400">
            {history.map((point) => (
              <tr key={point.computedAt}>
                <td className="py-1">{formatDate(point.computedAt)}</td>
                <td className="py-1 tabular-nums">{point.overallScore}</td>
                <td className="py-1 tabular-nums">{point.confidence}%</td>
                <td className="py-1 tabular-nums">{point.projectsAnalyzed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
