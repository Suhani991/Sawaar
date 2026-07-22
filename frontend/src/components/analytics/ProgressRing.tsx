import { CHART_SEQUENTIAL } from '@components/analytics/chartTheme';

interface ProgressRingProps {
  /** 0–100 */
  value: number;
  label: string;
  size?: number;
}

const STROKE_WIDTH = 8;
/** The meter contract: fill in the ramp's mid-dark step, unfilled track a lighter step of the same ramp. */
const FILL_COLOR = CHART_SEQUENTIAL[4];
const TRACK_COLOR = CHART_SEQUENTIAL[0];

/** A single ratio against its 0–100 ceiling — the "Progress Ring" KPI (engagement rate, interview rate, ...). */
export function ProgressRing({ value, label, size = 96 }: ProgressRingProps) {
  const clamped = Math.round(Math.min(100, Math.max(0, value)));
  const radius = (size - STROKE_WIDTH) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${clamped}%`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={TRACK_COLOR}
          strokeWidth={STROKE_WIDTH}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={FILL_COLOR}
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text
          x="50%"
          y="50%"
          dominantBaseline="middle"
          textAnchor="middle"
          className="fill-ivory-50 font-sans text-lg font-semibold"
        >
          {clamped}%
        </text>
      </svg>
      <p className="text-center text-xs text-ivory-500">{label}</p>
    </div>
  );
}
