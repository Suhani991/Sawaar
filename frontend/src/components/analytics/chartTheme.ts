/**
 * Chart color roles for the Analytics dashboard — SAWAAR has one theme (dark
 * luxury, no light/dark toggle), so these are plain hex constants rather than
 * CSS custom properties with a light/dark branch. Every chart here is
 * hand-rolled SVG (matching `components/trend/TrendTimeline.tsx` and
 * `TrendBars.tsx` — no charting library dependency), so gridlines/axis text
 * reference the existing `var(--color-obsidian-600)`/Tailwind ivory tokens
 * directly; only the series/sequential/status roles, which those components
 * don't already define, live here.
 *
 * `CHART_CATEGORICAL` is the dataviz skill's validated 8-hue dark-mode order,
 * re-validated against our actual obsidian-900 chart surface (#0d0d10):
 * `node scripts/validate_palette.js "<hexes>" --mode dark --surface "#0d0d10"`
 * → all six checks pass (worst adjacent CVD ΔE 8.4, normal-vision ΔE 19.3).
 * The order is the CVD-safety mechanism — never reorder or cycle past 8
 * series; fold the tail into "Other" instead.
 *
 * `CHART_ACCENT` (brand gold) is deliberately NOT part of the categorical set —
 * it is reserved for single-series charts (the "emphasis" form: one line in
 * the accent, no legend needed) and as the anchor of the sequential ramp,
 * consistent with gold's role everywhere else in the app (buttons, badges,
 * spinner, TrendScoreMeter). Status tones reuse the existing Badge
 * success/danger colors rather than inventing a second status scale.
 */
export const CHART_ACCENT = '#c9a961';

/** Gold 200→700, light→dark — the sequential ramp for magnitude (ProgressRing's fill/track). */
export const CHART_SEQUENTIAL = ['#f0e2b6', '#e3cd8f', '#d4b96e', '#c9a961', '#ab8a49', '#8a6f3a'] as const;

/** Fixed hue order — identity encoding for multi-series charts. Never reorder; never cycle past index 7. */
export const CHART_CATEGORICAL = [
  '#3987e5', // 1 blue
  '#d95926', // 2 orange
  '#199e70', // 3 aqua
  '#c98500', // 4 yellow
  '#d55181', // 5 magenta
  '#008300', // 6 green
  '#9085e9', // 7 violet
  '#e66767', // 8 red
] as const;

export const CHART_STATUS = {
  positive: '#34d399',
  negative: '#f87171',
  neutral: '#b8b2a4',
} as const;

export function categoricalColor(index: number): string {
  return CHART_CATEGORICAL[index % CHART_CATEGORICAL.length];
}
