import type { TrendBand } from '@/types/trend.types';

interface TrendScoreMeterProps {
  score: number;
  confidence: number;
  band: TrendBand;
}

const BAND_LABEL: Record<TrendBand, string> = {
  strong: 'Strongly on-trend',
  moderate: 'Moderately on-trend',
  emerging: 'Off the current cycle',
};

const SIZE = 200;
const STROKE = 12;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * The trend score is a single ratio against a limit (0-100), so it's a *meter*,
 * not a chart: an unfilled track in a lighter step of the same ramp, a filled
 * arc carrying the value, and the hero figure at the centre.
 *
 * The hero number deliberately uses the sans face (Inter), not the display
 * serif — a serif hero figure reads as decoration rather than data. Values use
 * the ivory text tokens; only the arc wears the gold. Proportional figures (no
 * tabular-nums) so a number like "89" doesn't look loose at display size.
 */
export function TrendScoreMeter({ score, confidence, band }: TrendScoreMeterProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = CIRCUMFERENCE * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Trend score ${clamped} out of 100. ${BAND_LABEL[band]}.`}
        >
          {/* Unfilled track — a lighter step of the same gold ramp, so state reads across the whole arc. */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--color-gold-700)"
            strokeOpacity={0.25}
            strokeWidth={STROKE}
          />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--color-gold-500)"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {/* Hero figure: sans, ≥48px, proportional figures. */}
          <span className="font-sans text-5xl font-semibold leading-none text-ivory-50">
            {clamped}
          </span>
          <span className="mt-1 text-xs text-ivory-600">out of 100</span>
        </div>
      </div>

      <p className="mt-4 text-sm font-medium text-ivory-200">{BAND_LABEL[band]}</p>
      <p className="text-xs text-ivory-600">{confidence}% confidence</p>
    </div>
  );
}
